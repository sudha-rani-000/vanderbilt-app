import { ZodError } from 'zod';
import { config } from '../config.js';

export const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const validate = (schema) => (req, res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  req.body = r.data;
  next();
};

export function notFound(req, res) { res.status(404).json({ error: 'Not found' }); }

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Validation failed' });
  if (err.code === 11000) return res.status(409).json({ error: 'Duplicate record' });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid identifier' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
  console.error(err); // never leak internals / patient data to the client
  res.status(500).json({ error: 'Internal server error', ...(config.isProd ? {} : { hint: err.message }) });
}
