// Pruebas de integración de la API. Requieren la base de datos creada (database/schema.sql + seed.sql).
// Ejecutar con: npm test
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';

const api = request(app);
const sufijo = Date.now();
const correo = `cliente${sufijo}@prueba.co`;
const clave = 'Clave12345';
let tokenCliente, tokenAdmin, idCliente;
const auth = (t) => ({ Authorization: `Bearer ${t}` });

after(async () => { await pool.end(); });

test('catálogo público: filtra por categoría y ordena por precio', async () => {
  const todos = await api.get('/api/productos').expect(200);
  assert.ok(todos.body.productos.length >= 8);
  const asc = await api.get('/api/productos?orden=asc').expect(200);
  const precios = asc.body.productos.map((p) => p.precio);
  assert.deepEqual(precios, [...precios].sort((a, b) => a - b));
  const desc = (await api.get('/api/productos?orden=desc').expect(200)).body.productos.map((p) => p.precio);
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
  const cat = (await api.get('/api/categorias')).body.find((c) => c.nombre === 'Ruta');
  const ruta = await api.get(`/api/productos?categoria=${cat.id_categoria}`).expect(200);
  assert.ok(ruta.body.productos.every((p) => p.categoria === 'Ruta'));
  await api.get('/api/productos/99999').expect(404);
});

test('registro valida campos, correo y duplicados; guarda hash', async () => {
  let r = await api.post('/api/auth/registro').send({}).expect(400);
  assert.equal(r.body.mensaje, 'Complete todos los campos obligatorios.');
  r = await api.post('/api/auth/registro').send({ nombre: 'Carlos Ruiz', correo: 'carlos@', clave }).expect(400);
  assert.equal(r.body.mensaje, 'Ingrese un correo electrónico válido.');
  await api.post('/api/auth/registro').send({ nombre: 'Carlos Ruiz', correo, clave }).expect(201);
  r = await api.post('/api/auth/registro').send({ nombre: 'Carlos Ruiz', correo, clave }).expect(409);
  assert.equal(r.body.mensaje, 'El correo electrónico ya se encuentra registrado.');
  const [[u]] = await pool.query('SELECT contrasena FROM usuario WHERE correo = ?', [correo]);
  assert.match(u.contrasena, /^\$2[aby]\$/);
  assert.notEqual(u.contrasena, clave);
});

test('login: errores genéricos, token y rol', async () => {
  let r = await api.post('/api/auth/login').send({ correo, clave: 'incorrecta1' }).expect(401);
  assert.equal(r.body.mensaje, 'Correo o contraseña incorrectos.');
  r = await api.post('/api/auth/login').send({ correo: 'no@existe.co', clave }).expect(401);
  assert.equal(r.body.mensaje, 'Correo o contraseña incorrectos.');
  r = await api.post('/api/auth/login').send({ correo: '', clave: '' }).expect(400);
  r = await api.post('/api/auth/login').send({ correo, clave }).expect(200);
  tokenCliente = r.body.token; idCliente = r.body.usuario.id;
  assert.equal(r.body.usuario.rol, 'cliente');
  r = await api.post('/api/auth/login').send({ correo: 'admin@bikestore.co', clave: 'Admin2026' }).expect(200);
  tokenAdmin = r.body.token;
  await api.get('/api/auth/yo').expect(401);
});

test('control de acceso por rol', async () => {
  await api.get('/api/admin/productos').expect(401);
  const r = await api.get('/api/admin/productos').set(auth(tokenCliente)).expect(403);
  assert.equal(r.body.mensaje, 'No tiene permisos para acceder a esta funcionalidad.');
  await api.get('/api/carrito').set(auth(tokenAdmin)).expect(403);
  await api.get('/api/carrito').expect(401);
});

test('recuperación de contraseña por enlace de un solo uso', async () => {
  let r = await api.post('/api/auth/recuperar').send({ correo: 'noexiste@x.co' }).expect(200);
  assert.equal(r.body.mensaje, 'Si el correo está registrado, recibirá las instrucciones para restablecer su contraseña.');
  assert.equal(r.body.enlaceDemo, undefined);
  await api.post('/api/auth/recuperar').send({ correo: 'mal' }).expect(400);
  r = await api.post('/api/auth/recuperar').send({ correo }).expect(200);
  const token = r.body.enlaceDemo.split('/').pop();
  await api.get(`/api/auth/enlace/${token}`).expect(200);
  await api.post('/api/auth/restablecer').send({ token, clave: 'Nueva12345' }).expect(200);
  r = await api.post('/api/auth/restablecer').send({ token, clave: 'Otra123456' }).expect(400);
  assert.equal(r.body.mensaje, 'El enlace de recuperación no es válido o ha expirado.');
  await api.post('/api/auth/login').send({ correo, clave: 'Nueva12345' }).expect(200);
  // un enlace nuevo invalida el anterior
  const a = (await api.post('/api/auth/recuperar').send({ correo })).body.enlaceDemo.split('/').pop();
  const b = (await api.post('/api/auth/recuperar').send({ correo })).body.enlaceDemo.split('/').pop();
  await api.get(`/api/auth/enlace/${a}`).expect(400);
  await api.get(`/api/auth/enlace/${b}`).expect(200);
  await pool.query('UPDATE enlace_recuperacion SET fecha_expiracion = NOW() - INTERVAL 1 MINUTE WHERE id_usuario = ?', [idCliente]);
  await api.get(`/api/auth/enlace/${b}`).expect(400);
  const login = await api.post('/api/auth/login').send({ correo, clave: 'Nueva12345' }).expect(200);
  tokenCliente = login.body.token;
});

test('carrito: agregar, acumular, límites de existencias y quitar', async () => {
  const lista = (await api.get('/api/productos?orden=asc')).body.productos;
  const barato = lista[0];
  let r = await api.post('/api/carrito').set(auth(tokenCliente)).send({ id_producto: barato.id_producto, cantidad: 2 }).expect(201);
  assert.equal(r.body.mensaje, 'Producto agregado al carrito.');
  r = await api.post('/api/carrito').set(auth(tokenCliente)).send({ id_producto: barato.id_producto, cantidad: 1 }).expect(201);
  assert.equal(r.body.items.length, 1);
  assert.equal(r.body.items[0].cantidad, 3);
  assert.equal(r.body.total, 3 * barato.precio);
  r = await api.post('/api/carrito').set(auth(tokenCliente)).send({ id_producto: barato.id_producto, cantidad: 999 }).expect(400);
  assert.match(r.body.mensaje, /supera las existencias/);
  r = await api.put(`/api/carrito/${barato.id_producto}`).set(auth(tokenCliente)).send({ cantidad: 1 }).expect(200);
  assert.equal(r.body.total, barato.precio);
  await api.put(`/api/carrito/${barato.id_producto}`).set(auth(tokenCliente)).send({ cantidad: -1 }).expect(400);
  await api.put(`/api/carrito/${barato.id_producto}`).set(auth(tokenCliente)).send({ cantidad: 0 }).expect(200);
  r = await api.get('/api/compras/resumen').set(auth(tokenCliente)).expect(400);
  assert.equal(r.body.mensaje, 'Su carrito está vacío.');
});

const envio = { nombre: 'Carlos Ruiz', correo, telefono: '3001234567', pais: 'Colombia', departamento: 'Cundinamarca', ciudad: 'Bogotá', direccion: 'Calle 45 # 12 - 30' };
const tarjeta = (n) => ({ metodo: 'visa', pago: { tarjeta: n, titular: 'CARLOS RUIZ', vence: '12/35', cvv: '123' }, envio });

test('compra: validaciones, rechazo conserva carrito y éxito es transaccional', async () => {
  const p = (await api.get('/api/productos?orden=asc')).body.productos[0];
  await api.post('/api/carrito').set(auth(tokenCliente)).send({ id_producto: p.id_producto, cantidad: 2 }).expect(201);
  let r = await api.post('/api/compras').set(auth(tokenCliente)).send({ metodo: 'visa', pago: {}, envio: {} }).expect(400);
  assert.equal(r.body.mensaje, 'Complete todos los campos');
  r = await api.post('/api/compras').set(auth(tokenCliente)).send(tarjeta('1234 5678 9012 3456')).expect(400);
  assert.ok(r.body.errores.tarjeta);
  r = await api.post('/api/compras').set(auth(tokenCliente)).send(tarjeta('4000 0000 0000 0002')).expect(402);
  assert.equal(r.body.mensaje, 'No fue posible procesar el pago. Inténtelo más tarde.');
  assert.equal((await api.get('/api/carrito').set(auth(tokenCliente))).body.items.length, 1);
  const antes = (await api.get(`/api/productos/${p.id_producto}`)).body.existencias;
  r = await api.post('/api/compras').set(auth(tokenCliente)).send(tarjeta('4111 1111 1111 1111')).expect(201);
  assert.equal(r.body.mensaje, 'Pago realizado con éxito.');
  assert.match(r.body.pedido.numero_pedido, /^BS-\d{6}$/);
  assert.equal(r.body.pedido.total, 2 * p.precio);
  assert.equal(r.body.pedido.estado_pago, 'Aprobado');
  assert.equal(r.body.pedido.referencia, '**** 1111');
  const despues = (await api.get(`/api/productos/${p.id_producto}`)).body.existencias;
  assert.equal(despues, antes - 2);
  assert.equal((await api.get('/api/carrito').set(auth(tokenCliente))).body.items.length, 0);
  const otro = await api.get(`/api/pedidos/${r.body.pedido.numero_pedido}`).set(auth(tokenCliente)).expect(200);
  assert.equal(otro.body.items[0].nombre, p.nombre);
});

test('compra: producto agotado mientras se paga no registra el pedido', async () => {
  const lista = (await api.get('/api/productos?orden=asc')).body.productos;
  const p = lista[1];
  await api.post('/api/carrito').set(auth(tokenCliente)).send({ id_producto: p.id_producto, cantidad: 1 }).expect(201);
  const [[{ n: pedidosAntes }]] = await pool.query('SELECT COUNT(*) AS n FROM pedido');
  await pool.query('UPDATE producto SET existencias = 0 WHERE id_producto = ?', [p.id_producto]);
  const r = await api.post('/api/compras').set(auth(tokenCliente)).send(tarjeta('4111111111111111')).expect(400);
  assert.match(r.body.mensaje, /No se registró el pedido/);
  const [[{ n: pedidosDespues }]] = await pool.query('SELECT COUNT(*) AS n FROM pedido');
  assert.equal(pedidosDespues, pedidosAntes);
  await pool.query('UPDATE producto SET existencias = ? WHERE id_producto = ?', [p.existencias, p.id_producto]);
  await api.delete(`/api/carrito/${p.id_producto}`).set(auth(tokenCliente)).expect(200);
});

test('administración de productos: validaciones, imagen, duplicados e inactivar', async () => {
  const cats = (await api.get('/api/categorias')).body;
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const nombre = `Bici de prueba ${sufijo}`;
  const base = (rq) => rq.field('nombre', nombre).field('descripcion', 'Bicicleta de prueba para pruebas automáticas.').field('id_categoria', cats[0].id_categoria);
  let r = await api.post('/api/admin/productos').set(auth(tokenAdmin)).field('nombre', '').expect(400);
  assert.equal(r.body.mensaje, 'Complete todos los campos obligatorios.');
  r = await base(api.post('/api/admin/productos').set(auth(tokenAdmin))).field('precio', '0').field('existencias', '5').attach('imagen', png, { filename: 'a.png', contentType: 'image/png' }).expect(400);
  assert.equal(r.body.mensaje, 'Ingrese valores numéricos válidos.');
  r = await base(api.post('/api/admin/productos').set(auth(tokenAdmin))).field('precio', '1500000').field('existencias', '5').attach('imagen', Buffer.from('hola'), { filename: 'a.txt', contentType: 'text/plain' }).expect(400);
  assert.match(r.body.mensaje, /formato de la imagen/);
  r = await base(api.post('/api/admin/productos').set(auth(tokenAdmin))).field('precio', '1500000').field('existencias', '5').attach('imagen', png, { filename: 'a.png', contentType: 'image/png' }).expect(201);
  const id = r.body.producto.id_producto;
  assert.ok(r.body.producto.imagen.startsWith('/uploads/productos/'));
  r = await base(api.post('/api/admin/productos').set(auth(tokenAdmin))).field('precio', '1').field('existencias', '5').attach('imagen', png, { filename: 'a.png', contentType: 'image/png' }).expect(409);
  assert.equal(r.body.mensaje, 'Ya existe un producto con ese nombre.');
  assert.ok((await api.get('/api/productos?q=prueba')).body.productos.some((p) => p.id_producto === id));
  r = await api.put(`/api/admin/productos/${id}`).set(auth(tokenAdmin)).send({ precio: 1700000, existencias: 9 }).expect(200);
  assert.equal(r.body.producto.precio, 1700000);
  await api.put(`/api/admin/productos/${id}`).set(auth(tokenAdmin)).send({ precio: -5 }).expect(400);
  r = await api.patch(`/api/admin/productos/${id}/estado`).set(auth(tokenAdmin)).send({ activo: false }).expect(200);
  assert.equal(r.body.mensaje, 'Producto desactivado correctamente.');
  r = await api.patch(`/api/admin/productos/${id}/estado`).set(auth(tokenAdmin)).send({ activo: false }).expect(400);
  assert.equal(r.body.mensaje, 'El producto ya se encuentra inactivo.');
  await api.get(`/api/productos/${id}`).expect(404);
  assert.ok(!(await api.get('/api/productos?q=prueba')).body.productos.some((p) => p.id_producto === id));
  const ins = (await api.get('/api/admin/productos?estado=inactivos').set(auth(tokenAdmin))).body.productos;
  assert.ok(ins.some((p) => p.id_producto === id));
  await api.patch(`/api/admin/productos/${id}/estado`).set(auth(tokenAdmin)).send({ activo: true }).expect(200);
});

test('administración de usuarios: filtros, roles y desactivación', async () => {
  let r = await api.get('/api/admin/usuarios?q=' + encodeURIComponent(correo)).set(auth(tokenAdmin)).expect(200);
  assert.equal(r.body.length, 1);
  assert.equal(r.body[0].contrasena, undefined);
  const admins = (await api.get('/api/admin/usuarios?rol=administrador').set(auth(tokenAdmin))).body;
  assert.ok(admins.every((u) => u.rol === 'administrador'));
  const idAdmin = admins.find((u) => u.correo === 'admin@bikestore.co').id_usuario;
  r = await api.patch(`/api/admin/usuarios/${idAdmin}/rol`).set(auth(tokenAdmin)).send({ rol: 'cliente' }).expect(403);
  assert.equal(r.body.mensaje, 'No puede modificar su propio rol.');
  r = await api.patch(`/api/admin/usuarios/${idAdmin}/estado`).set(auth(tokenAdmin)).send({ activo: false }).expect(403);
  assert.equal(r.body.mensaje, 'No puede desactivar su propia cuenta.');
  await api.patch(`/api/admin/usuarios/${idCliente}/rol`).set(auth(tokenAdmin)).send({ rol: 'dueño' }).expect(400);
  await api.patch(`/api/admin/usuarios/${idCliente}/estado`).set(auth(tokenAdmin)).send({ activo: false }).expect(200);
  // la sesión de un usuario desactivado deja de funcionar y no puede volver a entrar
  await api.get('/api/auth/yo').set(auth(tokenCliente)).expect(401);
  r = await api.post('/api/auth/login').send({ correo, clave: 'Nueva12345' }).expect(403);
  assert.equal(r.body.mensaje, 'Su cuenta se encuentra desactivada. Comuníquese con el administrador.');
  await api.patch(`/api/admin/usuarios/${idCliente}/estado`).set(auth(tokenAdmin)).send({ activo: true }).expect(200);
});

test('dashboard: totales, filtros, validación de fechas y exportación', async () => {
  let r = await api.get('/api/admin/dashboard').set(auth(tokenAdmin)).expect(200);
  assert.ok(r.body.pedidosTotal >= 1);
  assert.ok(r.body.masVendidos.length >= 1);
  const hoy = new Date().toISOString().slice(0, 10);
  r = await api.get(`/api/admin/dashboard?desde=${hoy}&hasta=2020-01-01`).set(auth(tokenAdmin)).expect(400);
  assert.equal(r.body.mensaje, 'La fecha inicial no puede ser posterior a la fecha final.');
  r = await api.get('/api/admin/dashboard?desde=2020-01-01&hasta=2020-01-02').set(auth(tokenAdmin)).expect(200);
  assert.equal(r.body.sinDatos, true);
  r = await api.get('/api/admin/dashboard?umbral=100').set(auth(tokenAdmin)).expect(200);
  assert.ok(r.body.alertas.length >= 8);
  await api.get('/api/admin/dashboard?umbral=-1').set(auth(tokenAdmin)).expect(400);
  const x = await api.get('/api/admin/informes/exportar?formato=xlsx').set(auth(tokenAdmin)).buffer().parse((res, cb) => { const d = []; res.on('data', (c) => d.push(c)); res.on('end', () => cb(null, Buffer.concat(d))); }).expect(200);
  assert.equal(x.body.slice(0, 2).toString(), 'PK');
  const p = await api.get('/api/admin/informes/exportar?formato=pdf').set(auth(tokenAdmin)).buffer().parse((res, cb) => { const d = []; res.on('data', (c) => d.push(c)); res.on('end', () => cb(null, Buffer.concat(d))); }).expect(200);
  assert.equal(p.body.slice(0, 4).toString(), '%PDF');
  r = await api.get('/api/admin/informes/exportar?formato=pdf&desde=2020-01-01&hasta=2020-01-02').set(auth(tokenAdmin)).expect(400);
  assert.equal(r.body.mensaje, 'No hay información para exportar.');
  await api.get('/api/admin/informes/exportar?formato=doc').set(auth(tokenAdmin)).expect(400);
});
