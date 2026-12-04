import * as repo from '../repositories/carritoRepository.js';
import * as productoRepo from '../repositories/productoRepository.js';
import { solicitudInvalida, noEncontrado } from '../utils/AppError.js';
import { esEntero } from '../utils/validadores.js';

/** Devuelve el carrito con subtotales y total. Retira o ajusta lo que ya no está disponible y lo informa */
export async function obtener(idUsuario) {
  const filas = await repo.listar(idUsuario);
  const avisos = []; const items = [];
  for (const f of filas) {
    if (!f.activo || f.existencias <= 0) {
      await repo.quitar(idUsuario, f.id_producto);
      avisos.push(`«${f.nombre}» ya no está disponible y se retiró del carrito.`);
      continue;
    }
    if (f.cantidad > f.existencias) {
      await repo.fijarCantidad(idUsuario, f.id_producto, f.existencias);
      avisos.push(`La cantidad de «${f.nombre}» se ajustó a las existencias disponibles (${f.existencias}).`);
      f.cantidad = f.existencias;
    }
    items.push({ ...f, subtotal: f.cantidad * f.precio });
  }
  return { items, total: items.reduce((s, i) => s + i.subtotal, 0), unidades: items.reduce((s, i) => s + i.cantidad, 0), avisos };
}

/** CU-09: agregar producto (si ya existe, incrementa la cantidad) */
export async function agregar(idUsuario, { id_producto, cantidad = 1 }) {
  if (!esEntero(id_producto) || !esEntero(cantidad) || Number(cantidad) < 1) throw solicitudInvalida('Indique un producto y una cantidad válida.');
  const p = await productoRepo.buscarPorId(Number(id_producto));
  if (!p || !p.activo) throw noEncontrado('El producto no está disponible.');
  if (p.existencias <= 0) throw solicitudInvalida('El producto no tiene existencias disponibles.');
  const nueva = (await repo.cantidadDe(idUsuario, p.id_producto)) + Number(cantidad);
  if (nueva > p.existencias) throw solicitudInvalida(`La cantidad solicitada supera las existencias disponibles (${p.existencias}).`);
  await repo.fijarCantidad(idUsuario, p.id_producto, nueva);
  return { mensaje: 'Producto agregado al carrito.', ...(await obtener(idUsuario)) };
}

/** CU-10: modificar cantidad; con 0 se quita el producto */
export async function modificar(idUsuario, idProducto, cantidad) {
  if (!esEntero(cantidad) || Number(cantidad) < 0) throw solicitudInvalida('La cantidad debe ser un número entero positivo.');
  const n = Number(cantidad);
  const actual = await repo.cantidadDe(idUsuario, Number(idProducto));
  if (!actual) throw noEncontrado('El producto no está en su carrito.');
  if (n === 0) await repo.quitar(idUsuario, Number(idProducto));
  else {
    const p = await productoRepo.buscarPorId(Number(idProducto));
    if (!p || !p.activo || n > p.existencias) throw solicitudInvalida(`La cantidad solicitada supera las existencias disponibles (${p?.existencias ?? 0}).`);
    await repo.fijarCantidad(idUsuario, Number(idProducto), n);
  }
  return obtener(idUsuario);
}

export async function quitar(idUsuario, idProducto) {
  await repo.quitar(idUsuario, Number(idProducto));
  return obtener(idUsuario);
}
