import { consultar } from '../config/db.js';

export const buscarPorId = async (id) => (await consultar('SELECT * FROM usuario WHERE id_usuario = ?', [id]))[0];
export const buscarPorCorreo = async (correo) => (await consultar('SELECT * FROM usuario WHERE correo = ?', [correo]))[0];

export async function crear({ nombre, correo, contrasena, rol = 'cliente' }) {
  const r = await consultar('INSERT INTO usuario (nombre, correo, contrasena, rol, activo) VALUES (?, ?, ?, ?, TRUE)', [nombre, correo, contrasena, rol]);
  return r.insertId;
}
export const actualizarContrasena = (id, hash) => consultar('UPDATE usuario SET contrasena = ? WHERE id_usuario = ?', [hash, id]);
export const actualizarRol = (id, rol) => consultar('UPDATE usuario SET rol = ? WHERE id_usuario = ?', [rol, id]);
export const actualizarEstado = (id, activo) => consultar('UPDATE usuario SET activo = ? WHERE id_usuario = ?', [activo, id]);

export const contarAdministradoresActivos = async () =>
  (await consultar("SELECT COUNT(*) AS n FROM usuario WHERE rol = 'administrador' AND activo = TRUE"))[0].n;

/** Listado para el panel administrativo (nunca incluye la contraseña) */
export async function listar({ q, rol, estado }) {
  const cond = []; const params = [];
  if (q) { cond.push('(nombre LIKE ? OR correo LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (rol) { cond.push('rol = ?'); params.push(rol); }
  if (estado === 'activos') cond.push('activo = TRUE');
  if (estado === 'inactivos') cond.push('activo = FALSE');
  return consultar(
    `SELECT id_usuario, nombre, correo, rol, activo, creado_en FROM usuario ${cond.length ? 'WHERE ' + cond.join(' AND ') : ''} ORDER BY nombre`,
    params);
}
