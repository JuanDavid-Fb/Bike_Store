import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { firmarToken } from '../middlewares/auth.js';
import * as usuarioRepo from '../repositories/usuarioRepository.js';
import * as enlaceRepo from '../repositories/enlaceRepository.js';
import { enviarEnlaceRecuperacion } from './notificacionService.js';
import { solicitudInvalida, AppError, conflicto } from '../utils/AppError.js';
import { texto, esCorreo, claveValida } from '../utils/validadores.js';

const MSG_CAMPOS = 'Complete todos los campos obligatorios.';
export const MSG_GENERICO_RECUPERACION = 'Si el correo está registrado, recibirá las instrucciones para restablecer su contraseña.';
export const MSG_ENLACE_INVALIDO = 'El enlace de recuperación no es válido o ha expirado.';
const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const publico = (u) => ({ id: u.id_usuario, nombre: u.nombre, correo: u.correo, rol: u.rol });

/** CU-04 + CU-05: registro con validación de correo; la contraseña se guarda con hash bcrypt */
export async function registrar(datos) {
  const nombre = texto(datos.nombre);
  const correo = texto(datos.correo).toLowerCase();
  const clave = datos.clave;
  const errores = {};
  if (!nombre) errores.nombre = 'Escribe tu nombre.';
  else if (nombre.length < 3 || nombre.length > 80) errores.nombre = 'El nombre debe tener entre 3 y 80 caracteres.';
  if (!correo) errores.correo = 'Escribe tu correo electrónico.';
  else if (!esCorreo(correo)) errores.correo = 'Ingrese un correo electrónico válido.';
  if (!clave) errores.clave = 'Escribe una contraseña.';
  else if (!claveValida(clave)) errores.clave = 'Mínimo 8 caracteres, con letras y números.';
  if (Object.keys(errores).length) {
    const vacios = !nombre || !correo || !clave;
    throw solicitudInvalida(vacios ? MSG_CAMPOS : Object.values(errores)[0], errores);
  }
  if (await usuarioRepo.buscarPorCorreo(correo)) {
    throw conflicto('El correo electrónico ya se encuentra registrado.', { correo: 'El correo electrónico ya se encuentra registrado.' });
  }
  const hash = await bcrypt.hash(clave, 10);
  await usuarioRepo.crear({ nombre, correo, contrasena: hash, rol: 'cliente' });
  return { mensaje: 'Registro exitoso.' };
}

/** CU-06: el mensaje de error no revela cuál de los dos datos es incorrecto */
export async function iniciarSesion({ correo, clave }) {
  const c = texto(correo).toLowerCase();
  if (!c || !clave) throw solicitudInvalida(MSG_CAMPOS, { ...(!c && { correo: 'Escribe tu correo.' }), ...(!clave && { clave: 'Escribe tu contraseña.' }) });
  const u = await usuarioRepo.buscarPorCorreo(c);
  const ok = u ? await bcrypt.compare(clave, u.contrasena) : await bcrypt.compare(clave, '$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
  if (!u || !ok) throw new AppError(401, 'Correo o contraseña incorrectos.');
  if (!u.activo) throw new AppError(403, 'Su cuenta se encuentra desactivada. Comuníquese con el administrador.');
  return { token: firmarToken(u), usuario: publico(u) };
}

/** CU-07 paso 1: genera un enlace único, de vigencia limitada y de un solo uso */
export async function solicitarRecuperacion({ correo }) {
  const c = texto(correo).toLowerCase();
  if (!c) throw solicitudInvalida('Escriba el correo electrónico con el que creó su cuenta.', { correo: 'Escriba su correo electrónico.' });
  if (!esCorreo(c)) throw solicitudInvalida('Ingrese un correo electrónico válido.', { correo: 'Ingrese un correo electrónico válido.' });
  const respuesta = { mensaje: MSG_GENERICO_RECUPERACION };
  const u = await usuarioRepo.buscarPorCorreo(c);
  if (!u) return respuesta;                         // no se revela si el correo existe
  await enlaceRepo.invalidarPendientes(u.id_usuario); // un enlace nuevo deja sin efecto los anteriores
  const token = crypto.randomBytes(32).toString('hex');
  const expira = new Date(Date.now() + env.vigenciaEnlaceMin * 60 * 1000);
  await enlaceRepo.crear(u.id_usuario, sha256(token), expira);
  const enlace = `${env.frontendUrl}/restablecer/${token}`;
  await enviarEnlaceRecuperacion(u.correo, u.nombre, enlace);
  if (env.exponerEnlaceDev) respuesta.enlaceDemo = enlace;   // solo demostraciones locales
  return respuesta;
}

export async function validarEnlace(token) {
  const e = await enlaceRepo.buscarVigente(sha256(String(token || '')));
  if (!e) throw solicitudInvalida(MSG_ENLACE_INVALIDO);
  return { valido: true };
}

/** CU-07 paso 2: guarda la nueva contraseña cifrada e invalida el enlace */
export async function restablecer({ token, clave }) {
  if (!claveValida(clave)) throw solicitudInvalida('Mínimo 8 caracteres, con letras y números.', { clave: 'Mínimo 8 caracteres, con letras y números.' });
  const e = await enlaceRepo.buscarVigente(sha256(String(token || '')));
  if (!e) throw solicitudInvalida(MSG_ENLACE_INVALIDO);
  await usuarioRepo.actualizarContrasena(e.id_usuario, await bcrypt.hash(clave, 10));
  await enlaceRepo.marcarUsado(e.id_enlace);
  return { mensaje: 'Contraseña actualizada correctamente.' };
}
