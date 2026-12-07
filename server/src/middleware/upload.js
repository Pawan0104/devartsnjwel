import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { cloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new AppError(400, 'VALIDATION_ERROR', 'Unsupported file type'));
    cb(null, true);
  },
});

export const singleUpload = upload.single('file');

export async function storeFile(file, folder = 'products') {
  if (!file) throw new AppError(400, 'VALIDATION_ERROR', 'No file provided');
  const cleanFolder = `aurelia/${folder.replace(/[^a-z0-9-]/gi, '')}`;
  if (env.cloudinary.enabled) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: cleanFolder, resource_type: file.mimetype.startsWith('video') ? 'video' : 'image', transformation: file.mimetype.startsWith('video') ? undefined : [{ fetch_format: 'auto', quality: 'auto' }] },
        (error, data) => (error ? reject(error) : resolve(data)),
      );
      stream.end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }
  if (env.isProd) throw new AppError(503, 'INTERNAL', 'Image storage is not configured');
  const dir = path.resolve(process.cwd(), 'uploads', cleanFolder);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${crypto.randomUUID()}${path.extname(file.originalname || '.bin').slice(0, 6)}`;
  fs.writeFileSync(path.join(dir, name), file.buffer);
  return { url: `/uploads/${cleanFolder}/${name}`, publicId: name };
}

export function serveLocalUploads(app) {
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  app.use('/uploads', (req, res, next) => {
    // Replaced local assets should refresh without manual cache clearing.
    res.setHeader('Cache-Control', 'no-cache');
    next();
  }, express.static(uploadsDir, { etag: true, lastModified: true, maxAge: 0, fallthrough: true }));
}
