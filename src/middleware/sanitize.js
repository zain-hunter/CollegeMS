import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mongoSanitize = require('express-mongo-sanitize');

export function sanitizeMongoInput(req, res, next) {
  if (mongoSanitize.sanitize) {
    mongoSanitize.sanitize(req.body);
    mongoSanitize.sanitize(req.params);
    mongoSanitize.sanitize(req.query);
  }
  next();
}
