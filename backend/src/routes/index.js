import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { autenticar, permitir } from '../middlewares/auth.js';
import { subirImagen } from '../middlewares/subida.js';
import * as auth from '../controllers/authController.js';
import * as tienda from '../controllers/tiendaController.js';
import * as admin from '../controllers/adminController.js';

const r = Router();
const limitarAuth = rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false, message: { mensaje: 'Demasiados intentos. Espere unos minutos e inténtelo de nuevo.' } });

// ---- Públicas: catálogo (no requiere sesión) ----
r.get('/categorias', tienda.categorias);
r.get('/productos', tienda.productos);
r.get('/productos/:id', tienda.producto);

// ---- Taller: servicios y citas ----
r.get('/taller/servicios', tienda.tallerServicios);
r.get('/taller/disponibilidad', tienda.tallerDisponibilidad);

// ---- Autenticación ----
r.post('/auth/registro', limitarAuth, auth.registro);
r.post('/auth/login', limitarAuth, auth.login);
r.post('/auth/recuperar', limitarAuth, auth.recuperar);
r.get('/auth/enlace/:token', auth.validarEnlace);
r.post('/auth/restablecer', limitarAuth, auth.restablecer);
r.get('/auth/yo', autenticar, auth.yo);

// ---- Cliente: carrito y compras ----
const cliente = [autenticar, permitir('cliente')];
r.get('/carrito', ...cliente, tienda.verCarrito);
r.post('/carrito', ...cliente, tienda.agregarAlCarrito);
r.put('/carrito/:id', ...cliente, tienda.modificarCarrito);
r.delete('/carrito/:id', ...cliente, tienda.quitarDelCarrito);
r.get('/compras/metodos', tienda.metodosPago);
r.get('/compras/resumen', ...cliente, tienda.resumen);
r.post('/compras', ...cliente, tienda.comprar);
r.get('/pedidos', ...cliente, tienda.misPedidos);
r.post('/citas', ...cliente, tienda.agendarCita);
r.get('/citas', ...cliente, tienda.misCitas);
r.delete('/citas/:codigo', ...cliente, tienda.cancelarCita);
r.get('/pedidos/:numero', ...cliente, tienda.comprobante);

// ---- Administrador ----
const adm = [autenticar, permitir('administrador')];
r.get('/admin/productos', ...adm, admin.listarProductos);
r.get('/admin/productos/:id', ...adm, admin.verProducto);
r.post('/admin/productos', ...adm, subirImagen, admin.registrarProducto);
r.put('/admin/productos/:id', ...adm, subirImagen, admin.actualizarProducto);
r.patch('/admin/productos/:id/estado', ...adm, admin.estadoProducto);
r.get('/admin/usuarios', ...adm, admin.listarUsuarios);
r.patch('/admin/usuarios/:id/rol', ...adm, admin.rolUsuario);
r.patch('/admin/usuarios/:id/estado', ...adm, admin.estadoUsuario);
r.get('/admin/dashboard', ...adm, admin.verDashboard);
r.get('/admin/informes/exportar', ...adm, admin.exportar);

export default r;
