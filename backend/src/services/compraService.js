import * as carritoRepo from '../repositories/carritoRepository.js';
import * as pedidoRepo from '../repositories/pedidoRepository.js';
import { transaccion } from '../config/db.js';
import { AppError, solicitudInvalida, noEncontrado } from '../utils/AppError.js';
import { texto, esCorreo, luhn } from '../utils/validadores.js';
import { obtener as obtenerCarrito } from './carritoService.js';

export const METODOS = {
  visa: { nombre: 'Visa', tipo: 'tarjeta' }, mastercard: { nombre: 'Mastercard', tipo: 'tarjeta' },
  pse: { nombre: 'PSE', tipo: 'pse' }, nequi: { nombre: 'Nequi', tipo: 'celular' }, daviplata: { nombre: 'Daviplata', tipo: 'celular' },
  addi: { nombre: 'Addi', tipo: 'credito' }, sistecredito: { nombre: 'Sistecrédito', tipo: 'credito' }, efectivo: { nombre: 'Efectivo', tipo: 'efectivo' },
};
export const BANCOS = ['Bancolombia', 'Davivienda', 'Banco de Bogotá', 'BBVA Colombia', 'Banco de Occidente', 'Scotiabank Colpatria', 'Banco Popular', 'Itaú', 'Banco Caja Social', 'Nequi'];
const dig = (v) => String(v || '').replace(/\D/g, '');

/** CU-11: resumen del pedido antes de pagar */
export async function resumen(idUsuario) {
  const c = await obtenerCarrito(idUsuario);
  if (!c.items.length) throw solicitudInvalida('Su carrito está vacío.');
  return c;
}

/** Valida el formulario de pago simulado (datos de cuenta + dirección de envío) */
function validarFormulario({ metodo, pago = {}, envio = {} }) {
  const m = METODOS[metodo];
  if (!m) throw solicitudInvalida('Elija un medio de pago.', { metodo: 'Elija un medio de pago.' });
  const faltan = {}; const malos = {};
  const req = (campo, valor, ok = true, msg = 'Revise este dato.') => {
    if (!String(valor ?? '').trim()) faltan[campo] = 'Este campo es obligatorio.';
    else if (!ok) malos[campo] = msg;
  };
  if (m.tipo === 'tarjeta') {
    req('tarjeta', pago.tarjeta, luhn(pago.tarjeta), 'El número de tarjeta no es válido.');
    req('titular', pago.titular, texto(pago.titular).length >= 3, 'Escribe el nombre como aparece en la tarjeta.');
    const f = /^(\d{2})\/(\d{2})$/.exec(String(pago.vence || '').trim());
    const vigente = f && Number(f[1]) >= 1 && Number(f[1]) <= 12 && (2000 + Number(f[2]) > new Date().getFullYear() || (2000 + Number(f[2]) === new Date().getFullYear() && Number(f[1]) >= new Date().getMonth() + 1));
    req('vence', pago.vence, !!vigente, 'La fecha de vencimiento no es válida (MM/AA).');
    req('cvv', pago.cvv, /^\d{3,4}$/.test(String(pago.cvv || '')), 'El código de seguridad debe tener 3 o 4 números.');
  } else if (m.tipo === 'pse') {
    req('banco', pago.banco, BANCOS.includes(pago.banco), 'Elige un banco de la lista.');
  } else if (m.tipo === 'celular' || m.tipo === 'credito') {
    req('celular', pago.celular, /^3\d{9}$/.test(dig(pago.celular)), 'Escribe un celular colombiano de 10 números.');
  }
  req('nombre', envio.nombre, texto(envio.nombre).length >= 3, 'Escribe el nombre de quien recibe.');
  req('correo', envio.correo, esCorreo(envio.correo), 'Ingrese un correo electrónico válido.');
  req('telefono', envio.telefono, /^\d{10}$/.test(dig(envio.telefono)), 'Escribe un teléfono de 10 números.');
  req('pais', envio.pais);
  req('ciudad', envio.ciudad);
  req('direccion', envio.direccion, texto(envio.direccion).length >= 6, 'Escribe la dirección completa.');
  if (Object.keys(faltan).length) throw solicitudInvalida('Complete todos los campos', { ...malos, ...faltan });
  if (Object.keys(malos).length) throw solicitudInvalida('Revise los datos marcados e inténtelo de nuevo.', malos);
  return m;
}

/** El pago es simulado: no se cobra dinero real ni se guardan datos sensibles */
function simularPago(metodo, m, pago) {
  const t = dig(pago.tarjeta), c = dig(pago.celular);
  if ((m.tipo === 'tarjeta' && t.slice(-4) === '0002') || ((m.tipo === 'celular' || m.tipo === 'credito') && c.slice(-4) === '0000')) {
    throw new AppError(402, 'No fue posible procesar el pago. Inténtelo más tarde.');
  }
  const referencia = m.tipo === 'tarjeta' ? `**** ${t.slice(-4)}` : m.tipo === 'pse' ? pago.banco
    : (m.tipo === 'celular' || m.tipo === 'credito') ? `Cel. ***${c.slice(-4)}` : 'Pago contra entrega';
  return { referencia, estado: m.tipo === 'efectivo' ? 'Pendiente (contra entrega)' : 'Aprobado', metodo: m.nombre };
}

/**
 * CU-12: pedido, detalle, pago, existencias y carrito se guardan en UNA transacción.
 * Si un producto se agotó, no se registra nada.
 */
export async function realizarCompra(idUsuario, cuerpo) {
  const m = validarFormulario(cuerpo);
  if (!(await carritoRepo.listar(idUsuario)).length) throw solicitudInvalida('Su carrito está vacío.');
  const pagoSim = simularPago(cuerpo.metodo, m, cuerpo.pago || {});
  const e = cuerpo.envio;
  const direccion = [texto(e.direccion), texto(e.detalle), texto(e.ciudad), texto(e.departamento), texto(e.pais)].filter(Boolean).join(', ').slice(0, 200);

  const numero = await transaccion(async (con) => {
    const items = await carritoRepo.listar(idUsuario, con);
    if (!items.length) throw solicitudInvalida('Su carrito está vacío.');
    const bloqueados = await pedidoRepo.bloquearProductos(con, items.map((i) => i.id_producto));
    const porId = new Map(bloqueados.map((p) => [p.id_producto, p]));
    let total = 0;
    const lineas = items.map((i) => {
      const p = porId.get(i.id_producto);
      if (!p || !p.activo || p.existencias < i.cantidad) {
        throw solicitudInvalida(`El producto «${i.nombre}» ya no está disponible o no tiene existencias suficientes. No se registró el pedido.`);
      }
      total += p.precio * i.cantidad;
      return { id_producto: p.id_producto, nombre: p.nombre, cantidad: i.cantidad, precio: p.precio };
    });
    const ped = await pedidoRepo.crearPedido(con, { idUsuario, total, direccion });
    for (const l of lineas) {
      await pedidoRepo.crearDetalle(con, ped.id, l);
      await pedidoRepo.descontarExistencias(con, l.id_producto, l.cantidad);
    }
    await pedidoRepo.crearPago(con, ped.id, pagoSim);
    await carritoRepo.vaciar(idUsuario, con);
    return ped.numero;
  });
  return { mensaje: 'Pago realizado con éxito.', pedido: await pedidoRepo.comprobante(numero, idUsuario) };
}

export async function comprobante(idUsuario, numero) {
  const c = await pedidoRepo.comprobante(numero, idUsuario);
  if (!c) throw noEncontrado('No se encontró el pedido.');
  return c;
}
export const misPedidos = (idUsuario) => pedidoRepo.listarDeUsuario(idUsuario);
