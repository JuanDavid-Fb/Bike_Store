import app from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';

try {
  await pool.query('SELECT 1');
} catch (e) {
  console.error('No se pudo conectar a MySQL. Revisa DB_HOST, DB_USER, DB_PASSWORD y DB_NAME en el archivo .env\n', e.message);
  process.exit(1);
}
app.listen(env.puerto, () => console.log(`BIKESTORE API lista en http://localhost:${env.puerto}`));
