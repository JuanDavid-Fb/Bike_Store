import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const rutaNoEncontrada = (_req, res) => res.status(404).json({ mensaje: 'Recurso no encontrado.' });

// Manejo de errores centralizado con códigos HTTP correctos
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    return res.status(error.estado).json({ mensaje: error.message, ...(error.errores ? { errores: error.errores } : {}) });
  }
  if (error instanceof multer.MulterError) {
    const m = error.code === 'LIMIT_FILE_SIZE' ? 'La imagen pesa más de 5 MB.' : 'No fue posible cargar la imagen.';
    return res.status(400).json({ mensaje: m, errores: { imagen: m } });
  }
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ mensaje: 'El cuerpo de la solicitud no es válido.' });
  console.error('[error]', error);
  res.status(500).json({ mensaje: 'Ocurrió un error inesperado. Inténtelo de nuevo.' });
}
