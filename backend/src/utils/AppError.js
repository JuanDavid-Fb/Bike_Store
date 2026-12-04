/** Error esperado de la aplicación: lleva el código HTTP y un mensaje claro para el usuario */
export class AppError extends Error {
  constructor(estado, mensaje, errores = null) {
    super(mensaje);
    this.estado = estado;
    this.errores = errores;
  }
}
export const solicitudInvalida = (m, errores) => new AppError(400, m, errores);
export const noAutorizado = (m = 'Debe iniciar sesión para acceder a esta funcionalidad.') => new AppError(401, m);
export const prohibido = (m = 'No tiene permisos para acceder a esta funcionalidad.') => new AppError(403, m);
export const noEncontrado = (m) => new AppError(404, m);
export const conflicto = (m, errores) => new AppError(409, m, errores);
