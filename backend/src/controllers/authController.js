import { asyncHandler } from '../utils/asyncHandler.js';
import * as auth from '../services/authService.js';

export const registro = asyncHandler(async (req, res) => res.status(201).json(await auth.registrar(req.body)));
export const login = asyncHandler(async (req, res) => res.json(await auth.iniciarSesion(req.body)));
export const yo = (req, res) => res.json({ usuario: req.usuario });
export const recuperar = asyncHandler(async (req, res) => res.json(await auth.solicitarRecuperacion(req.body)));
export const validarEnlace = asyncHandler(async (req, res) => res.json(await auth.validarEnlace(req.params.token)));
export const restablecer = asyncHandler(async (req, res) => res.json(await auth.restablecer(req.body)));
