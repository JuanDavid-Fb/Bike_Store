import { asyncHandler } from '../utils/asyncHandler.js';
import * as catalogo from '../services/catalogoService.js';
import * as carrito from '../services/carritoService.js';
import * as compras from '../services/compraService.js';

export const categorias = asyncHandler(async (_q, res) => res.json(await catalogo.categorias()));
export const productos = asyncHandler(async (req, res) => res.json(await catalogo.listar(req.query)));
export const producto = asyncHandler(async (req, res) => res.json(await catalogo.detalle(req.params.id)));

export const verCarrito = asyncHandler(async (req, res) => res.json(await carrito.obtener(req.usuario.id)));
export const agregarAlCarrito = asyncHandler(async (req, res) => res.status(201).json(await carrito.agregar(req.usuario.id, req.body)));
export const modificarCarrito = asyncHandler(async (req, res) => res.json(await carrito.modificar(req.usuario.id, req.params.id, req.body.cantidad)));
export const quitarDelCarrito = asyncHandler(async (req, res) => res.json(await carrito.quitar(req.usuario.id, req.params.id)));

export const resumen = asyncHandler(async (req, res) => res.json(await compras.resumen(req.usuario.id)));
export const comprar = asyncHandler(async (req, res) => res.status(201).json(await compras.realizarCompra(req.usuario.id, req.body)));
export const misPedidos = asyncHandler(async (req, res) => res.json(await compras.misPedidos(req.usuario.id)));
export const comprobante = asyncHandler(async (req, res) => res.json(await compras.comprobante(req.usuario.id, req.params.numero)));
export const metodosPago = (_q, res) => res.json({ metodos: Object.entries(compras.METODOS).map(([clave, m]) => ({ clave, ...m })), bancos: compras.BANCOS });

import * as taller from '../services/tallerService.js';
export const tallerServicios = asyncHandler(async (_q, res) => res.json(taller.servicios()));
export const tallerDisponibilidad = asyncHandler(async (req, res) => res.json(await taller.disponibilidad(req.query.fecha)));
export const agendarCita = asyncHandler(async (req, res) => res.status(201).json(await taller.agendar(req.usuario.id, req.body)));
export const misCitas = asyncHandler(async (req, res) => res.json(await taller.misCitas(req.usuario.id)));
export const cancelarCita = asyncHandler(async (req, res) => res.json(await taller.cancelar(req.usuario.id, req.params.codigo)));
