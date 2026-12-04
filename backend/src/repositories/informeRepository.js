import { consultar } from '../config/db.js';

// Filtro común: rango de fechas (inclusive) y categoría
function filtros({ desde, hasta, categoria }) {
  const cond = []; const params = [];
  if (desde) { cond.push('p.fecha_pedido >= ?'); params.push(desde); }
  if (hasta) { cond.push('p.fecha_pedido < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(hasta); }
  if (categoria) { cond.push('pr.id_categoria = ?'); params.push(categoria); }
  return { where: cond.length ? 'WHERE ' + cond.join(' AND ') : '', params };
}
const UNION = `FROM detalle_pedido d JOIN pedido p ON p.id_pedido = d.id_pedido
               JOIN producto pr ON pr.id_producto = d.id_producto JOIN categoria c ON c.id_categoria = pr.id_categoria`;

export async function resumen(f) {
  const { where, params } = filtros(f);
  return (await consultar(
    `SELECT COALESCE(SUM(d.cantidad * d.precio_unitario), 0) AS ventas, COUNT(DISTINCT p.id_pedido) AS pedidos, COALESCE(SUM(d.cantidad), 0) AS unidades ${UNION} ${where}`, params))[0];
}
export async function masVendidos(f, limite = 10) {
  const { where, params } = filtros(f);
  return consultar(
    `SELECT pr.id_producto, pr.nombre, c.nombre AS categoria, SUM(d.cantidad) AS unidades, SUM(d.cantidad * d.precio_unitario) AS ingresos
     ${UNION} ${where} GROUP BY pr.id_producto, pr.nombre, c.nombre ORDER BY unidades DESC, ingresos DESC LIMIT ?`, [...params, limite]);
}
export async function ventasPorDia(f) {
  const { where, params } = filtros(f);
  return consultar(
    `SELECT DATE_FORMAT(p.fecha_pedido, '%Y-%m-%d') AS dia, SUM(d.cantidad * d.precio_unitario) AS ventas, COUNT(DISTINCT p.id_pedido) AS pedidos
     ${UNION} ${where} GROUP BY dia ORDER BY dia`, params);
}
export async function pedidos(f, limite = 100) {
  const { where, params } = filtros(f);
  return consultar(
    `SELECT p.numero_pedido, p.fecha_pedido, u.nombre AS cliente, pg.estado_pago,
            SUM(d.cantidad) AS unidades, SUM(d.cantidad * d.precio_unitario) AS total,
            GROUP_CONCAT(CONCAT(d.nombre_producto, ' x', d.cantidad) ORDER BY d.nombre_producto SEPARATOR ', ') AS productos
     ${UNION} JOIN usuario u ON u.id_usuario = p.id_usuario JOIN pago pg ON pg.id_pedido = p.id_pedido ${where}
     GROUP BY p.id_pedido, p.numero_pedido, p.fecha_pedido, u.nombre, pg.estado_pago ORDER BY p.fecha_pedido DESC, p.id_pedido DESC LIMIT ?`, [...params, limite]);
}
export async function alertasExistencias({ categoria, umbral }) {
  const cond = ['p.activo = TRUE', 'p.existencias <= ?']; const params = [umbral];
  if (categoria) { cond.push('p.id_categoria = ?'); params.push(categoria); }
  return consultar(
    `SELECT p.id_producto, p.nombre, c.nombre AS categoria, p.existencias FROM producto p JOIN categoria c ON c.id_categoria = p.id_categoria
     WHERE ${cond.join(' AND ')} ORDER BY p.existencias, p.nombre`, params);
}
