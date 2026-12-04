import * as repo from '../repositories/productoRepository.js';
import { noEncontrado, solicitudInvalida } from '../utils/AppError.js';

/** Convierte el JSON de detalle y las tallas en estructuras listas para la interfaz */
export function formatear(p) {
  let detalle = p.detalle;
  if (typeof detalle === 'string') { try { detalle = JSON.parse(detalle); } catch { detalle = null; } }
  return { ...p, detalle: detalle || null, tallas: p.tallas ? p.tallas.split(',') : [] };
}

export const categorias = () => repo.listarCategorias();

/** CU-01, CU-02 y CU-03: catálogo público (solo productos activos), filtro por categoría y orden por precio */
export async function listar({ categoria, tipo, orden, q, pagina = 1, limite = 12 }) {
  if (orden && !['asc', 'desc'].includes(orden)) throw solicitudInvalida('El criterio de orden no es válido.');
  const lim = Math.min(Math.max(parseInt(limite, 10) || 12, 1), 48);
  const pag = Math.max(parseInt(pagina, 10) || 1, 1);
  const { filas, total } = await repo.listar({
    soloActivos: true, q: q?.trim() || null, categoria: categoria ? Number(categoria) : null, tipo: ['bicicleta', 'accesorio'].includes(tipo) ? tipo : null, orden, limite: lim, desplazamiento: (pag - 1) * lim,
  });
  return { productos: filas.map(formatear), total, pagina: pag, paginas: Math.max(Math.ceil(total / lim), 1) };
}

export async function detalle(id) {
  const p = await repo.buscarPorId(Number(id));
  if (!p || !p.activo) throw noEncontrado('El producto no está disponible.');
  return formatear(p);
}
