import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import { Alerta, Campo, Cargando } from '../components/Comunes.jsx';
import { api, urlImagen } from '../api/cliente.js';
import { dinero, RE_CORREO } from '../utils/formato.js';
import { useCarrito } from '../context/CarritoContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import visa from '../assets/pago-visa.png';
import mastercard from '../assets/pago-mastercard.png';
import pse from '../assets/pago-pse.png';
import nequi from '../assets/pago-nequi.png';
import daviplata from '../assets/pago-daviplata.png';
import addi from '../assets/pago-addi.png';
import sistecredito from '../assets/pago-sistecredito.png';

const LOGOS = { visa, mastercard, pse, nequi, daviplata, addi, sistecredito };
const DEPARTAMENTOS = ['Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá', 'Caldas', 'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca', 'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño', 'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia', 'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada'];

const soloDigitos = (v) => v.replace(/\D/g, '');
const formatoTarjeta = (v) => soloDigitos(v).slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
const formatoVence = (v) => { const d = soloDigitos(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

/** HU-08: resumen del pedido + pago simulado con datos de cuenta y dirección de envío */
export default function Pago() {
  const { usuario } = useAuth();
  const { carrito, cargando, refrescar } = useCarrito();
  const ir = useNavigate();
  const [metodos, setMetodos] = useState([]);
  const [bancos, setBancos] = useState([]);
  const [metodo, setMetodo] = useState('visa');
  const [pago, setPago] = useState({ tarjeta: '', titular: '', vence: '', cvv: '', banco: '', celular: '' });
  const [envio, setEnvio] = useState({ nombre: usuario?.nombre || '', correo: usuario?.correo || '', telefono: '', pais: 'Colombia', departamento: '', ciudad: '', direccion: '', detalle: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [revisado, setRevisado] = useState(false);

  useEffect(() => { api.get('/compras/metodos').then((r) => { setMetodos(r.metodos); setBancos(r.bancos); }).catch(() => {}); refrescar().finally(() => setRevisado(true)); }, [refrescar]);
  const tipo = metodos.find((m) => m.clave === metodo)?.tipo;

  if (!revisado) return <div className="contenedor pagina"><Cargando /></div>;
  if (carrito.items.length === 0 && !enviando) return <Navigate to="/carrito" replace />;

  const setP = (k) => (e) => setPago((s) => ({ ...s, [k]: e.target.value }));
  const setE = (k) => (e) => setEnvio((s) => ({ ...s, [k]: e.target.value }));

  // Validación en el navegador (el servidor vuelve a validar todo)
  const validar = () => {
    const er = {}; const f = (k, v) => !String(v).trim() && (er[k] = 'Este campo es obligatorio.');
    if (tipo === 'tarjeta') { f('tarjeta', pago.tarjeta); f('titular', pago.titular); f('vence', pago.vence); f('cvv', pago.cvv); }
    if (tipo === 'pse') f('banco', pago.banco);
    if (tipo === 'celular' || tipo === 'credito') f('celular', pago.celular);
    ['nombre', 'correo', 'telefono', 'departamento', 'ciudad', 'direccion'].forEach((k) => f(k, envio[k]));
    if (!er.correo && !RE_CORREO.test(envio.correo.trim())) er.correo = 'Ingrese un correo electrónico válido.';
    if (!er.telefono && soloDigitos(envio.telefono).length !== 10) er.telefono = 'Escribe un teléfono de 10 números.';
    return er;
  };

  const pagar = async (ev) => {
    ev.preventDefault();
    setError('');
    const er = validar();
    setErrores(er);
    if (Object.keys(er).length) { setError('Complete los campos marcados para continuar.'); document.querySelector('.campo-error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    setEnviando(true);
    try {
      const r = await api.post('/compras', { metodo, pago, envio });
      await refrescar();
      ir(`/pedido/${r.pedido.numero_pedido}`, { replace: true, state: { nuevo: true } });
    } catch (e) {
      setErrores(e.errores || {});
      setError(e.estado === 402 ? `${e.message} Puedes intentarlo de nuevo: tu carrito se conservó.` : e.message);
      await refrescar();
    } finally { setEnviando(false); }
  };

  return (
    <div className="contenedor pagina">
      <header className="pagina-cab"><div><h1>Finalizar compra</h1><p className="sub">Pago simulado: no se hace ningún cobro real ni se guardan tus datos de tarjeta.</p></div></header>
      <form className="dos-col" onSubmit={pagar} noValidate>
        <div className="col-form">
          <section className="panel">
            <h2><Icono nombre="tarjeta" /> Medio de pago</h2>
            <div className="metodos" role="radiogroup" aria-label="Medio de pago">
              {metodos.map((m) => (
                <button type="button" key={m.clave} role="radio" aria-checked={metodo === m.clave} className={`metodo${metodo === m.clave ? ' activo' : ''}`} onClick={() => { setMetodo(m.clave); setErrores({}); }}>
                  {LOGOS[m.clave] ? <img src={LOGOS[m.clave]} alt="" /> : <Icono nombre="caja" tam={22} />}
                  <span>{m.nombre}</span>
                </button>
              ))}
            </div>

            {tipo === 'tarjeta' && (
              <div className="grid-campos">
                <Campo etiqueta="Número de tarjeta" id="tarjeta" error={errores.tarjeta} ayuda="Prueba: 4111 1111 1111 1111 (aprobada) · 4000 0000 0000 0002 (rechazada)">
                  <input id="tarjeta" inputMode="numeric" autoComplete="cc-number" value={pago.tarjeta} onChange={(e) => setPago((s) => ({ ...s, tarjeta: formatoTarjeta(e.target.value) }))} placeholder="0000 0000 0000 0000" /></Campo>
                <Campo etiqueta="Nombre del titular" id="titular" error={errores.titular}><input id="titular" autoComplete="cc-name" value={pago.titular} onChange={setP('titular')} placeholder="Como aparece en la tarjeta" /></Campo>
                <Campo etiqueta="Vencimiento" id="vence" error={errores.vence}><input id="vence" inputMode="numeric" autoComplete="cc-exp" value={pago.vence} onChange={(e) => setPago((s) => ({ ...s, vence: formatoVence(e.target.value) }))} placeholder="MM/AA" /></Campo>
                <Campo etiqueta="Código de seguridad" id="cvv" error={errores.cvv}><input id="cvv" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={pago.cvv} onChange={(e) => setPago((s) => ({ ...s, cvv: soloDigitos(e.target.value) }))} placeholder="CVV" /></Campo>
              </div>
            )}
            {tipo === 'pse' && (
              <div className="grid-campos"><Campo etiqueta="Banco" id="banco" error={errores.banco}>
                <select id="banco" value={pago.banco} onChange={setP('banco')}><option value="">Selecciona tu banco</option>{bancos.map((b) => <option key={b}>{b}</option>)}</select></Campo></div>
            )}
            {(tipo === 'celular' || tipo === 'credito') && (
              <div className="grid-campos"><Campo etiqueta="Celular de la cuenta" id="celular" error={errores.celular} ayuda="Prueba: un celular que termine en 0000 simula un pago rechazado.">
                <input id="celular" inputMode="numeric" value={pago.celular} onChange={(e) => setPago((s) => ({ ...s, celular: soloDigitos(e.target.value).slice(0, 10) }))} placeholder="3001234567" /></Campo></div>
            )}
            {tipo === 'efectivo' && <p className="nota">Pagas en efectivo cuando recibas tu bicicleta. El pedido queda registrado como pendiente.</p>}
          </section>

          <section className="panel">
            <h2><Icono nombre="camion" /> Dirección de envío</h2>
            <div className="grid-campos">
              <Campo etiqueta="Nombre de quien recibe" id="nombre" error={errores.nombre}><input id="nombre" autoComplete="name" value={envio.nombre} onChange={setE('nombre')} /></Campo>
              <Campo etiqueta="Correo electrónico" id="correo" error={errores.correo}><input id="correo" type="email" autoComplete="email" value={envio.correo} onChange={setE('correo')} /></Campo>
              <Campo etiqueta="Teléfono" id="telefono" error={errores.telefono}><input id="telefono" inputMode="numeric" autoComplete="tel" value={envio.telefono} onChange={(e) => setEnvio((s) => ({ ...s, telefono: soloDigitos(e.target.value).slice(0, 10) }))} placeholder="3001234567" /></Campo>
              <Campo etiqueta="País" id="pais"><select id="pais" value={envio.pais} onChange={setE('pais')}><option>Colombia</option></select></Campo>
              <Campo etiqueta="Departamento" id="departamento" error={errores.departamento}>
                <select id="departamento" value={envio.departamento} onChange={setE('departamento')}><option value="">Selecciona</option>{DEPARTAMENTOS.map((d) => <option key={d}>{d}</option>)}</select></Campo>
              <Campo etiqueta="Ciudad" id="ciudad" error={errores.ciudad}><input id="ciudad" value={envio.ciudad} onChange={setE('ciudad')} /></Campo>
              <div className="span-2"><Campo etiqueta="Dirección" id="direccion" error={errores.direccion}><input id="direccion" autoComplete="street-address" value={envio.direccion} onChange={setE('direccion')} placeholder="Calle 45 # 12 - 30" /></Campo></div>
              <div className="span-2"><Campo etiqueta="Apartamento, torre o indicaciones (opcional)" id="detalle"><input id="detalle" value={envio.detalle} onChange={setE('detalle')} /></Campo></div>
            </div>
          </section>
        </div>

        <aside className="resumen resumen-fijo">
          <h2>Tu pedido</h2>
          <ul className="mini-lista">
            {carrito.items.map((i) => (
              <li key={i.id_producto}><img src={urlImagen(i.imagen)} alt="" /><div><b>{i.nombre}</b><small>{i.cantidad} × {dinero(i.precio)}</small></div><strong>{dinero(i.subtotal)}</strong></li>
            ))}
          </ul>
          <dl><div><dt>Envío</dt><dd className="verde">Gratis</dd></div><div className="total"><dt>Total a pagar</dt><dd>{dinero(carrito.total)}</dd></div></dl>
          <Alerta>{error}</Alerta>
          <button type="submit" className="btn btn-primario btn-grande ancho" disabled={enviando}>{enviando ? <><span className="spinner chico" /> Procesando pago…</> : <>Pagar {dinero(carrito.total)}</>}</button>
          <Link to="/carrito" className="btn btn-fantasma ancho">Volver al carrito</Link>
        </aside>
      </form>
    </div>
  );
}
