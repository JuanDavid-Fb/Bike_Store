import * as repo from '../repositories/productoRepository.js';
import { solicitudInvalida, noEncontrado, conflicto } from '../utils/AppError.js';
import { texto, esEntero } from '../utils/validadores.js';
import { borrarArchivo } from '../middlewares/subida.js';

const MSG_CAMPOS = 'Complete todos los campos obligatorios.';
const MSG_NUM = 'Ingrese valores numéricos válidos.';

/** Valida los datos de un producto (CU-13 y CU-14). Devuelve los datos limpios */
async function validar(d, { idActual = null, exigirImagen = false, imagen }) {
  const nombre = texto(d.nombre), descripcion = String(d.descripcion ?? '').trim();
  const errores = {};
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  if (!nombre) errores.nombre = 'Escribe el nombre del producto.';
  else if (nombre.length < 3 || nombre.length > 80) errores.nombre = 'El nombre debe tener entre 3 y 80 caracteres.';
  if (vacio(d.id_categoria)) errores.id_categoria = 'Elige una categoría.';
  else if (!esEntero(d.id_categoria) || !(await repo.categoriaExiste(Number(d.id_categoria)))) errores.id_categoria = 'Elige una categoría de la lista.';
  if (!descripcion) errores.descripcion = 'Escribe una descripción.';
  else if (descripcion.length < 10 || descripcion.length > 2000) errores.descripcion = 'La descripción debe tener entre 10 y 2000 caracteres.';
  const faltaNum = [];
  if (vacio(d.precio)) { errores.precio = 'Escribe el precio.'; faltaNum.push('precio'); }
  else if (!esEntero(d.precio) || Number(d.precio) <= 0 || Number(d.precio) > 999999999) errores.precio = 'El precio debe ser un número entero mayor a 0.';
  if (vacio(d.existencias)) { errores.existencias = 'Escribe las existencias.'; faltaNum.push('existencias'); }
  else if (!esEntero(d.existencias) || Number(d.existencias) < 0 || Number(d.existencias) > 100000) errores.existencias = 'Las existencias deben ser un número entero, 0 o más.';
  if (exigirImagen && !imagen) errores.imagen = 'Elige una imagen del producto.';
  if (Object.keys(errores).length) {
    const hayFaltante = !nombre || vacio(d.id_categoria) || !descripcion || faltaNum.length || (exigirImagen && !imagen);
    const hayNumeroMalo = errores.precio?.includes('entero') || errores.existencias?.includes('entero');
    throw solicitudInvalida(hayFaltante ? MSG_CAMPOS : hayNumeroMalo ? MSG_NUM : Object.values(errores)[0], errores);
  }
  const igual = await repo.buscarPorNombre(nombre);
  if (igual && igual.id_producto !== idActual) throw conflicto('Ya existe un producto con ese nombre.', { nombre: 'Ya existe un producto con ese nombre.' });
  return { nombre, descripcion, id_categoria: Number(d.id_categoria), precio: Number(d.precio), existencias: Number(d.existencias) };
}

const rutaImagen = (archivo) => (archivo ? `/uploads/productos/${archivo.filename}` : null);

export async function listar({ q, categoria, estado, pagina = 1, limite = 50 }) {
  const lim = Math.min(Math.max(parseInt(limite, 10) || 50, 1), 100);
  const pag = Math.max(parseInt(pagina, 10) || 1, 1);
  const { filas, total } = await repo.listar({
    soloActivos: false, q: q?.trim() || null, categoria: categoria ? Number(categoria) : null,
    estado: ['activos', 'inactivos'].includes(estado) ? estado : null, limite: lim, desplazamiento: (pag - 1) * lim,
  });
  return { productos: filas, total, pagina: pag, paginas: Math.max(Math.ceil(total / lim), 1) };
}

export async function obtener(id) {
  const p = await repo.buscarPorId(Number(id));
  if (!p) throw noEncontrado('No se encontró el producto.');
  return p;
}

export async function registrar(datos, archivo) {
  try {
    const d = await validar(datos, { exigirImagen: true, imagen: archivo });
    const id = await repo.crear({ ...d, imagen: rutaImagen(archivo) });
    return { mensaje: 'Producto registrado correctamente.', producto: await repo.buscarPorId(id) };
  } catch (e) { if (archivo) borrarArchivo(rutaImagen(archivo)); throw e; }
}

/** CU-14: actualizar precio, existencias y otros datos (los campos no enviados se conservan) */
export async function actualizar(id, datos, archivo) {
  try {
    const actual = await obtener(id);
    const d = await validar({
      nombre: datos.nombre ?? actual.nombre, descripcion: datos.descripcion ?? actual.descripcion,
      id_categoria: datos.id_categoria ?? actual.id_categoria, precio: datos.precio ?? actual.precio, existencias: datos.existencias ?? actual.existencias,
    }, { idActual: actual.id_producto, imagen: true });
    await repo.actualizar(actual.id_producto, { ...d, imagen: archivo ? rutaImagen(archivo) : actual.imagen });
    if (archivo) borrarArchivo(actual.imagen);
    return { mensaje: 'Producto actualizado correctamente.', producto: await repo.buscarPorId(actual.id_producto) };
  } catch (e) { if (archivo) borrarArchivo(rutaImagen(archivo)); throw e; }
}

/** CU-15: el producto no se elimina, se inactiva (conserva los pedidos anteriores). También se puede reactivar */
export async function cambiarEstado(id, activo) {
  if (typeof activo !== 'boolean') throw solicitudInvalida('Indique el estado del producto.');
  const p = await obtener(id);
  if (!activo && !p.activo) throw solicitudInvalida('El producto ya se encuentra inactivo.');
  if (activo && p.activo) throw solicitudInvalida('El producto ya se encuentra activo.');
  await repo.cambiarEstado(p.id_producto, activo);
  return { mensaje: activo ? 'Producto activado correctamente.' : 'Producto desactivado correctamente.', producto: await repo.buscarPorId(p.id_producto) };
}
