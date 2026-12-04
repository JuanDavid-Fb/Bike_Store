import * as repo from '../repositories/usuarioRepository.js';
import { solicitudInvalida, noEncontrado, prohibido } from '../utils/AppError.js';

export const listar = (filtros) => repo.listar({
  q: filtros.q?.trim() || null,
  rol: ['cliente', 'administrador'].includes(filtros.rol) ? filtros.rol : null,
  estado: filtros.estado,
});

async function existente(id) {
  const u = await repo.buscarPorId(Number(id));
  if (!u) throw noEncontrado('No se encontró el usuario.');
  return u;
}

/** CU-17: asignar rol */
export async function asignarRol(idAdmin, id, rol) {
  if (!['cliente', 'administrador'].includes(rol)) throw solicitudInvalida('Elija un rol válido.');
  const u = await existente(id);
  if (u.id_usuario === idAdmin) throw prohibido('No puede modificar su propio rol.');
  if (u.rol === 'administrador' && rol !== 'administrador' && u.activo && (await repo.contarAdministradoresActivos()) <= 1) {
    throw prohibido('Debe quedar al menos un administrador activo.');
  }
  await repo.actualizarRol(u.id_usuario, rol);
  return { mensaje: 'Rol asignado correctamente.' };
}

/** CU-18: activar o desactivar cuenta (no se eliminan sus datos) */
export async function cambiarEstado(idAdmin, id, activo) {
  if (typeof activo !== 'boolean') throw solicitudInvalida('Indique el estado de la cuenta.');
  const u = await existente(id);
  if (u.id_usuario === idAdmin) throw prohibido('No puede desactivar su propia cuenta.');
  if (!activo && u.rol === 'administrador' && u.activo && (await repo.contarAdministradoresActivos()) <= 1) {
    throw prohibido('Debe quedar al menos un administrador activo.');
  }
  await repo.actualizarEstado(u.id_usuario, activo);
  return { mensaje: 'Estado del usuario actualizado correctamente.' };
}
