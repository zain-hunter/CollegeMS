import { randomUUID } from 'node:crypto';

export function requestContext(req, res, next) {
  const correlationId =
    typeof req.headers['x-correlation-id'] === 'string'
      ? req.headers['x-correlation-id']
      : randomUUID();

  req.correlationId = correlationId;
  res.setHeader('X-Correlation-ID', correlationId);
  next();
}
