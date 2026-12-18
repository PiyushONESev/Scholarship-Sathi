import { AppError } from './error.middleware.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.') || source,
        message: issue.message
      }));
      return next(new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details));
    }
    req[source] = result.data;
    return next();
  };
}
