import { consultar } from '../config/db.js';

export async function crearPedido(con, { idUsuario, total, direccion }) {
  const r = await consultar('INSERT INTO pedido (id_usuario, numero_pedido, total, direccion_envio) VALUES (?, ?, ?, ?)',
    [idUsuario, `TMP${Date.now() % 1e9}`, total, direccion], con);
  // El número de pedido se deriva del identificador: es único por construcción
  const numero = `BS-${100000 + r.insertId}`;
  await consultar('UPDATE pedido SET numero_pedido = ? WHERE id_pedido = ?', [numero, r.insertId], con);
  return { id: r.insertId, numero };
}
export const crearDetalle = (con, idPedido, i) => consultar(
  'INSERT INTO detalle_pedido (id_pedido, id_producto, nombre_producto, cantidad, precio_unitario) VALUES (?, ?, ?, ?, ?)',
  [idPedido, i.id_producto, i.nombre, i.cantidad, i.precio], con);
export const crearPago = (con, idPedido, p) => consultar(
  'INSERT INTO pago (id_pedido, referencia, estado_pago, metodo_pago) VALUES (?, ?, ?, ?)', [idPedido, p.referencia, p.estado, p.metodo], con);
export const descontarExistencias = (con, idProducto, cantidad) =>
  consultar('UPDATE producto SET existencias = existencias - ? WHERE id_producto = ?', [cantidad, idProducto], con);
export const bloquearProductos = (con, ids) =>
  consultar('SELECT id_producto, nombre, precio, existencias, activo FROM producto WHERE id_producto IN (?) ORDER BY id_producto FOR UPDATE', [ids], con);

export const listarDeUsuario = (idUsuario) => consultar(
  `SELECT p.numero_pedido, p.fecha_pedido, p.total, pg.estado_pago FROM pedido p JOIN pago pg ON pg.id_pedido = p.id_pedido
   WHERE p.id_usuario = ? ORDER BY p.fecha_pedido DESC, p.id_pedido DESC`, [idUsuario]);

export async function comprobante(numero, idUsuario) {
  const cab = (await consultar(
    `SELECT p.id_pedido, p.numero_pedido, p.fecha_pedido, p.total, p.direccion_envio, pg.metodo_pago, pg.referencia, pg.estado_pago
     FROM pedido p JOIN pago pg ON pg.id_pedido = p.id_pedido WHERE p.numero_pedido = ? AND p.id_usuario = ?`, [numero, idUsuario]))[0];
  if (!cab) return null;
  cab.items = await consultar('SELECT id_producto, nombre_producto AS nombre, cantidad, precio_unitario FROM detalle_pedido WHERE id_pedido = ? ORDER BY nombre_producto', [cab.id_pedido]);
  return cab;
}
