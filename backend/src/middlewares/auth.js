import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { noAutorizado, prohibido } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as usuarioRepo from '../repositories/usuarioRepository.js';

export const firmarToken = (u) => jwt.sign({ id: u.id_usuario, rol: u.rol }, env.jwtSecreto, { expiresIn: env.jwtExpira });

/** CU-19: verifica la sesión (JWT) y que la cuenta siga activa; el rol se lee de la base de datos */
export const autenticar = asyncHandler(async (req, _res, next) => {
  const cab = req.headers.authorization || '';
  const token = cab.startsWith('Bearer ') ? cab.slice(7) : null;
  if (!token) throw noAutorizado();
  let payload;
  try { payload = jwt.verify(token, env.jwtSecreto); }
  catch { throw noAutorizado('Su sesión expiró. Inicie sesión de nuevo.'); }
  const u = await usuarioRepo.buscarPorId(payload.id);
  if (!u || !u.activo) throw noAutorizado('Su sesión ya no es válida. Inicie sesión de nuevo.');
  req.usuario = { id: u.id_usuario, nombre: u.nombre, correo: u.correo, rol: u.rol };
  next();
});

/** Permite el paso solo a los roles indicados */
export const permitir = (...roles) => (req, _res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol)) return next(prohibido());
  next();
};
