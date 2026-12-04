import { consultar } from '../config/db.js';

const BASE = `SELECT p.id_producto, p.id_categoria, c.nombre AS categoria, c.tipo, p.nombre, p.marca, p.uso, p.descripcion, p.precio, p.precio_anterior, p.tallas, p.detalle, p.existencias, p.imagen, p.activo
              FROM producto p JOIN categoria c ON c.id_categoria = p.id_categoria`;

export const listarCategorias = () => consultar('SELECT id_categoria, nombre, tipo FROM categoria ORDER BY id_categoria');
export const categoriaExiste = async (id) => (await consultar('SELECT 1 FROM categoria WHERE id_categoria = ?', [id])).length > 0;
export const buscarPorId = async (id, con) => (await consultar(`${BASE} WHERE p.id_producto = ?`, [id], con))[0];
export const buscarPorNombre = async (nombre) => (await consultar('SELECT id_producto FROM producto WHERE nombre = ?', [nombre]))[0];

/** Listado con filtros, orden y paginación (el catálogo filtra y ordena directamente en la base de datos) */
export async function listar({ soloActivos, q, categoria, tipo, estado, orden, limite, desplazamiento }) {
  const cond = []; const params = [];
  if (soloActivos) cond.push('p.activo = TRUE');
  if (estado === 'activos') cond.push('p.activo = TRUE');
  if (estado === 'inactivos') cond.push('p.activo = FALSE');
  if (categoria) { cond.push('p.id_categoria = ?'); params.push(categoria); }
  if (tipo) { cond.push('c.tipo = ?'); params.push(tipo); }
  if (q) { cond.push('(p.nombre LIKE ? OR p.descripcion LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  const where = cond.length ? 'WHERE ' + cond.join(' AND ') : '';
  const ord = orden === 'asc' ? 'p.precio ASC, p.nombre' : orden === 'desc' ? 'p.precio DESC, p.nombre' : 'p.id_producto';
  const total = (await consultar(`SELECT COUNT(*) AS n FROM producto p JOIN categoria c ON c.id_categoria = p.id_categoria ${where}`, params))[0].n;
  const filas = await consultar(`${BASE} ${where} ORDER BY ${ord} LIMIT ? OFFSET ?`, [...params, limite, desplazamiento]);
  return { filas, total };
}

export async function crear(d) {
  const r = await consultar(
    'INSERT INTO producto (id_categoria, nombre, descripcion, precio, existencias, imagen, activo) VALUES (?, ?, ?, ?, ?, ?, TRUE)',
    [d.id_categoria, d.nombre, d.descripcion, d.precio, d.existencias, d.imagen]);
  return r.insertId;
}
export const actualizar = (id, d) => consultar(
  'UPDATE producto SET id_categoria = ?, nombre = ?, descripcion = ?, precio = ?, existencias = ?, imagen = ? WHERE id_producto = ?',
  [d.id_categoria, d.nombre, d.descripcion, d.precio, d.existencias, d.imagen, id]);
export const cambiarEstado = (id, activo) => consultar('UPDATE producto SET activo = ? WHERE id_producto = ?', [activo, id]);
