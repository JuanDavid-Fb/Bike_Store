import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import rutas from './routes/index.js';
import { errorHandler, rutaNoEncontrada } from './middlewares/errorHandler.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.frontendUrl.split(','), exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(path.join(raiz, 'uploads'), { maxAge: '7d' }));
app.get('/api/salud', (_q, res) => res.json({ estado: 'ok' }));
app.use('/api', rutas);
app.use(rutaNoEncontrada);
app.use(errorHandler);

export default app;
