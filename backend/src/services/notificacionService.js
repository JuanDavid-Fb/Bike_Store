import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// Único punto de contacto con el servidor SMTP (arquitectura en capas)
const transporte = env.smtp.host
  ? nodemailer.createTransport({ host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465, auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined })
  : null;

export async function enviarEnlaceRecuperacion(correo, nombre, enlace) {
  const asunto = 'Restablece tu contraseña de BIKESTORE';
  const html = `<p>Hola ${nombre},</p><p>Recibimos una solicitud para restablecer tu contraseña. Abre este enlace para crear una nueva (vale ${env.vigenciaEnlaceMin} minutos y solo se puede usar una vez):</p><p><a href="${enlace}">${enlace}</a></p><p>Si no fuiste tú, ignora este mensaje.</p>`;
  if (!transporte) {
    console.log(`\n[correo de práctica] Para: ${correo}\n[correo de práctica] Enlace de recuperación: ${enlace}\n`);
    return;
  }
  await transporte.sendMail({ from: env.smtp.from, to: correo, subject: asunto, html });
}
