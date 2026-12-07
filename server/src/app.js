import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';
import { serveLocalUploads } from './middleware/upload.js';
import { env } from './config/env.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(cors({ origin: env.publicUrl.split(',').map((s) => s.trim()), credentials: true }));
app.use(compression());
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buf) => { req.rawBody = buf; },
}));
app.use(cookieParser());
app.use('/api', apiLimiter, routes);
serveLocalUploads(app);

if (env.isProd) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (fs.existsSync(root)) {
    app.use(express.static(root, { maxAge: '1y', index: false }));
    app.get('*', (_req, res) => res.sendFile(path.join(root, 'index.html')));
  }
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
