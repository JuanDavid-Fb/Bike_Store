import { consultar } from '../config/db.js';

export const listar = (idUsuario, con) => consultar(
  `SELECT c.id_producto, c.cantidad, p.nombre, p.precio, p.imagen, p.existencias, p.activo, cat.nombre AS categoria
   FROM carrito c JOIN producto p ON p.id_producto = c.id_producto JOIN categoria cat ON cat.id_categoria = p.id_categoria
   WHERE c.id_usuario = ? ORDER BY p.nombre`, [idUsuario], con);
export const cantidadDe = async (idUsuario, idProducto) =>
  (await consultar('SELECT cantidad FROM carrito WHERE id_usuario = ? AND id_producto = ?', [idUsuario, idProducto]))[0]?.cantidad || 0;
export const fijarCantidad = (idUsuario, idProducto, cantidad) => consultar(
  'INSERT INTO carrito (id_usuario, id_producto, cantidad) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE cantidad = VALUES(cantidad)', [idUsuario, idProducto, cantidad]);
export const quitar = (idUsuario, idProducto) => consultar('DELETE FROM carrito WHERE id_usuario = ? AND id_producto = ?', [idUsuario, idProducto]);
export const vaciar = (idUsuario, con) => consultar('DELETE FROM carrito WHERE id_usuario = ?', [idUsuario], con);
