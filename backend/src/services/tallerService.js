import crypto from 'node:crypto';
import { consultar } from '../config/db.js';
import { solicitudInvalida, conflicto, noEncontrado } from '../utils/AppError.js';
import { texto, esFecha } from '../utils/validadores.js';

export const SERVICIOS = [
  { clave: 'Alistamiento y armado', precio: 0, descripcion: 'Revisión completa y primer ajuste de tu bicicleta nueva.', duracion: '45 min' },
  { clave: 'Mantenimiento básico', precio: 90000, descripcion: 'Lavado, lubricación, ajuste de cambios y frenos, presión de llantas.', duracion: '1 h' },
  { clave: 'Mantenimiento completo', precio: 220000, descripcion: 'Desarme, limpieza profunda, cambio de líquidos, centrado de ruedas y revisión de rodamientos.', duracion: '3 h' },
  { clave: 'Ajuste de suspensión', precio: 130000, descripcion: 'Presión, rebote y sag según tu peso y tipo de terreno.', duracion: '1 h' },
  { clave: 'Cambio de llantas y cámaras', precio: 60000, descripcion: 'Montaje de llantas, cámaras o sellante tubeless.', duracion: '40 min' },
];
export const HORAS = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
const CUPOS = 2; // bicicletas que el taller atiende al mismo tiempo

const hoy = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); // hora de Colombia

export const servicios = () => ({ servicios: SERVICIOS, horas: HORAS });

/** Horas con cupo para una fecha (el taller cierra los domingos) */
export async function disponibilidad(fecha) {
  if (!esFecha(fecha)) throw solicitudInvalida('Elija una fecha válida.');
  const dia = new Date(`${fecha}T12:00:00`).getDay();
  if (dia === 0) return { fecha, cerrado: true, horas: [] };
  const filas = await consultar("SELECT hora, COUNT(*) AS n FROM cita WHERE fecha = ? AND estado <> 'Cancelada' GROUP BY hora", [fecha]);
  const usados = Object.fromEntries(filas.map((f) => [f.hora, f.n]));
  return { fecha, cerrado: false, horas: HORAS.map((h) => ({ hora: h, libre: (usados[h] || 0) < CUPOS })) };
}

export async function agendar(idUsuario, d) {
  const errores = {};
  const servicio = SERVICIOS.find((s) => s.clave === d.servicio);
  const bicicleta = texto(d.bicicleta);
  const notas = texto(d.notas).slice(0, 300);
  if (!servicio) errores.servicio = 'Elija un servicio.';
  if (!esFecha(d.fecha)) errores.fecha = 'Elija una fecha.';
  else if (d.fecha < hoy()) errores.fecha = 'La fecha no puede ser anterior a hoy.';
  else if (new Date(`${d.fecha}T12:00:00`).getDay() === 0) errores.fecha = 'El taller no atiende los domingos.';
  if (!HORAS.includes(d.hora)) errores.hora = 'Elija una hora.';
  if (!bicicleta) errores.bicicleta = 'Escriba la marca y modelo de su bicicleta.';
  if (Object.keys(errores).length) throw solicitudInvalida(Object.values(errores).length > 1 && !bicicleta ? 'Complete todos los campos obligatorios.' : Object.values(errores)[0], errores);
  const [{ n }] = await consultar("SELECT COUNT(*) AS n FROM cita WHERE fecha = ? AND hora = ? AND estado <> 'Cancelada'", [d.fecha, d.hora]);
  if (n >= CUPOS) throw conflicto('Esa hora ya no tiene cupo. Elija otra.', { hora: 'Sin cupo en esa hora.' });
  const codigo = 'TL-' + crypto.randomInt(100000, 999999);
  await consultar('INSERT INTO cita (id_usuario, codigo, servicio, fecha, hora, bicicleta, notas) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [idUsuario, codigo, servicio.clave, d.fecha, d.hora, bicicleta, notas || null]);
  return { mensaje: 'Cita confirmada. Te esperamos en el taller.', codigo };
}

export const misCitas = (idUsuario) => consultar(
  "SELECT codigo, servicio, DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, hora, bicicleta, notas, estado FROM cita WHERE id_usuario = ? ORDER BY fecha DESC, hora DESC", [idUsuario]);

export async function cancelar(idUsuario, codigo) {
  const r = await consultar("UPDATE cita SET estado = 'Cancelada' WHERE id_usuario = ? AND codigo = ? AND estado = 'Confirmada'", [idUsuario, codigo]);
  if (!r.affectedRows) throw noEncontrado('No se encontró la cita.');
  return { mensaje: 'Cita cancelada.' };
}
