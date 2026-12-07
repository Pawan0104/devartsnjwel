export function ok(res, data, meta, status = 200) {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

export function created(res, data) {
  return ok(res, data, undefined, 201);
}

export function fail(res, status, code, message, details) {
  return res.status(status).json({ success: false, error: { code, message, ...(details ? { details } : {}) } });
}
