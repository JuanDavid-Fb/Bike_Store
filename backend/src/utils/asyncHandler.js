// Evita repetir try/catch en cada controlador: los errores llegan al errorHandler
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
