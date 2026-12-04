import mysql from 'mysql2/promise';
import { env } from './env.js';

// Pool de conexiones: se reutilizan en lugar de abrir una por consulta
export const pool = mysql.createPool({
  ...env.db,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  charset: 'utf8mb4',
  // MySQL 8 (caching_sha2_password): necesario para conectar sin SSL en entorno local
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  allowPublicKeyRetrieval: process.env.DB_SSL !== 'true',
});

/** Ejecuta una consulta parametrizada (nunca se concatenan valores en el SQL) */
export async function consultar(sql, params = [], conexion = pool) {
  const [filas] = await conexion.query(sql, params);
  return filas;
}

/** Ejecuta varias operaciones en una sola transacción; si algo falla se revierte todo */
export async function transaccion(trabajo) {
  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    const resultado = await trabajo(con);
    await con.commit();
    return resultado;
  } catch (error) {
    await con.rollback();
    throw error;
  } finally {
    con.release();
  }
}
