import * as repo from '../repositories/informeRepository.js';
import { solicitudInvalida } from '../utils/AppError.js';
import { esFecha, esEntero } from '../utils/validadores.js';

/** Valida los filtros del dashboard (CU-23) */
export function normalizarFiltros(q) {
  const f = { desde: q.desde || null, hasta: q.hasta || null, categoria: q.categoria ? Number(q.categoria) : null, umbral: 3 };
  if ((f.desde && !esFecha(f.desde)) || (f.hasta && !esFecha(f.hasta))) throw solicitudInvalida('Las fechas no tienen un formato válido.');
  if (f.desde && f.hasta && f.desde > f.hasta) throw solicitudInvalida('La fecha inicial no puede ser posterior a la fecha final.');
  if (q.categoria && !esEntero(q.categoria)) throw solicitudInvalida('La categoría no es válida.');
  if (q.umbral !== undefined && q.umbral !== '') {
    if (!esEntero(q.umbral) || Number(q.umbral) < 0) throw solicitudInvalida('El umbral de existencias debe ser un número entero, 0 o más.');
    f.umbral = Number(q.umbral);
  }
  return f;
}

/** CU-20 a CU-23: ventas, más vendidos, cantidad de pedidos y alertas, con filtros por fecha y categoría */
export async function obtener(filtros) {
  const [resumen, top, serie, pedidos, alertas] = await Promise.all([
    repo.resumen(filtros), repo.masVendidos(filtros, 10), repo.ventasPorDia(filtros), repo.pedidos(filtros, 100),
    repo.alertasExistencias(filtros),
  ]);
  return {
    filtros,
    ventas: resumen.ventas, pedidosTotal: resumen.pedidos, unidades: resumen.unidades,
    masVendidos: top, ventasPorDia: serie, pedidos, alertas,
    sinDatos: resumen.pedidos === 0,
  };
}
