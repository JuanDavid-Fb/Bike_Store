import { consultar } from '../config/db.js';

export const invalidarPendientes = (idUsuario) => consultar('UPDATE enlace_recuperacion SET usado = TRUE WHERE id_usuario = ? AND usado = FALSE', [idUsuario]);
export const crear = (idUsuario, tokenHash, expira) =>
  consultar('INSERT INTO enlace_recuperacion (id_usuario, token_hash, usado, fecha_expiracion) VALUES (?, ?, FALSE, ?)', [idUsuario, tokenHash, expira]);
export const buscarVigente = async (tokenHash) =>
  (await consultar('SELECT * FROM enlace_recuperacion WHERE token_hash = ? AND usado = FALSE AND fecha_expiracion > NOW()', [tokenHash]))[0];
export const marcarUsado = (id) => consultar('UPDATE enlace_recuperacion SET usado = TRUE WHERE id_enlace = ?', [id]);
