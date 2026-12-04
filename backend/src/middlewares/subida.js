import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { solicitudInvalida } from '../utils/AppError.js';

export const carpetaProductos = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads/productos');
fs.mkdirSync(carpetaProductos, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const almacen = multer.diskStorage({
  destination: (_r, _f, cb) => cb(null, carpetaProductos),
  filename: (_r, file, cb) => cb(null, crypto.randomUUID() + (EXT[file.mimetype] || '')),
});

// Solo JPG, PNG o WEBP de hasta 5 MB
export const subirImagen = multer({
  storage: almacen,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_r, file, cb) => EXT[file.mimetype]
    ? cb(null, true)
    : cb(solicitudInvalida('El formato de la imagen no es válido. Usa JPG, PNG o WEBP.', { imagen: 'El formato de la imagen no es válido. Usa JPG, PNG o WEBP.' })),
}).single('imagen');

export const borrarArchivo = (rutaPublica) => {
  if (!rutaPublica || !rutaPublica.startsWith('/uploads/productos/')) return;
  fs.promises.unlink(path.join(carpetaProductos, path.basename(rutaPublica))).catch(() => {});
};
