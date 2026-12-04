import 'dotenv/config';

export const env = {
  puerto: Number(process.env.PORT) || 4000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'bikestore',
  },
  jwtSecreto: process.env.JWT_SECRET || 'secreto-solo-para-desarrollo',
  jwtExpira: process.env.JWT_EXPIRA || '8h',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'BIKESTORE <no-responder@bikestore.co>',
  },
  exponerEnlaceDev: process.env.EXPONER_ENLACE_DEV === 'true',
  vigenciaEnlaceMin: 15,
};
