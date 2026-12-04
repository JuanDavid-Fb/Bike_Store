import { asyncHandler } from '../utils/asyncHandler.js';
import * as productos from '../services/productoAdminService.js';
import * as usuarios from '../services/usuarioAdminService.js';
import * as dashboard from '../services/dashboardService.js';
import * as informes from '../services/informeService.js';
import * as catalogoRepo from '../repositories/productoRepository.js';

export const listarProductos = asyncHandler(async (req, res) => res.json(await productos.listar(req.query)));
export const verProducto = asyncHandler(async (req, res) => res.json(await productos.obtener(req.params.id)));
export const registrarProducto = asyncHandler(async (req, res) => res.status(201).json(await productos.registrar(req.body, req.file)));
export const actualizarProducto = asyncHandler(async (req, res) => res.json(await productos.actualizar(req.params.id, req.body, req.file)));
export const estadoProducto = asyncHandler(async (req, res) => res.json(await productos.cambiarEstado(req.params.id, req.body.activo)));

export const listarUsuarios = asyncHandler(async (req, res) => res.json(await usuarios.listar(req.query)));
export const rolUsuario = asyncHandler(async (req, res) => res.json(await usuarios.asignarRol(req.usuario.id, req.params.id, req.body.rol)));
export const estadoUsuario = asyncHandler(async (req, res) => res.json(await usuarios.cambiarEstado(req.usuario.id, req.params.id, req.body.activo)));

export const verDashboard = asyncHandler(async (req, res) => res.json(await dashboard.obtener(dashboard.normalizarFiltros(req.query))));
export const exportar = asyncHandler(async (req, res) => {
  const filtros = dashboard.normalizarFiltros(req.query);
  const cat = filtros.categoria ? (await catalogoRepo.listarCategorias()).find((c) => c.id_categoria === filtros.categoria)?.nombre : null;
  const r = await informes.generar(req.query.formato, filtros, cat);
  res.setHeader('Content-Type', r.tipo);
  res.setHeader('Content-Disposition', `attachment; filename="${r.nombre}"`);
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  res.send(r.buffer);
});
