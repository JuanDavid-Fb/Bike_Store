import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import { Alerta, Campo, Cargando } from '../components/Comunes.jsx';
import { api } from '../api/cliente.js';
import { dinero, fechaCorta } from '../utils/formato.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const hoy = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);

/** Servicio de taller: catálogo de servicios y agenda de citas (requiere cuenta de cliente) */
export default function Taller() {
  const { usuario, esCliente } = useAuth();
  const avisar = useToast();
  const [info, setInfo] = useState(null);
  const [citas, setCitas] = useState([]);
  const [f, setF] = useState({ servicio: '', fecha: '', hora: '', bicicleta: '', notas: '' });
  const [dispo, setDispo] = useState(null);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cargarCitas = useCallback(() => { if (esCliente) api.get('/citas').then(setCitas).catch(() => {}); }, [esCliente]);
  useEffect(() => { api.get('/taller/servicios').then(setInfo).catch((e) => setError(e.message)); }, []);
  useEffect(cargarCitas, [cargarCitas]);
  useEffect(() => {
    if (!f.fecha) { setDispo(null); return; }
    api.get('/taller/disponibilidad', { fecha: f.fecha }).then(setDispo).catch(() => setDispo(null));
  }, [f.fecha]);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value, ...(k === 'fecha' ? { hora: '' } : {}) }));
  const enviar = async (ev) => {
    ev.preventDefault(); setError(''); setErrores({});
    setEnviando(true);
    try {
      const r = await api.post('/citas', f);
      avisar(`${r.mensaje} Código ${r.codigo}`);
      setF({ servicio: '', fecha: '', hora: '', bicicleta: '', notas: '' }); setDispo(null); cargarCitas();
    } catch (e) { setError(e.message); setErrores(e.errores || {}); } finally { setEnviando(false); }
  };
  const cancelar = async (c) => {
    if (!window.confirm(`¿Cancelar la cita ${c.codigo}?`)) return;
    try { const r = await api.delete(`/citas/${c.codigo}`); avisar(r.mensaje); cargarCitas(); } catch (e) { avisar(e.message, 'error'); }
  };

  return (
    <div className="contenedor pagina">
      <header className="pagina-cab"><div><span className="etiqueta etiqueta-osca">Servicio de taller</span><h1>Agenda el mantenimiento de tu bicicleta</h1>
        <p className="sub">Mecánicos certificados, repuestos originales y entrega el mismo día en servicios básicos. Atendemos de lunes a sábado.</p></div></header>

      {!info && !error ? <Cargando /> : (
        <div className="servicios-taller">
          {info?.servicios.map((s) => (
            <button type="button" key={s.clave} className={`serv-card${f.servicio === s.clave ? ' activo' : ''}`} onClick={() => setF((x) => ({ ...x, servicio: s.clave }))}>
              <span><Icono nombre="llave" tam={22} /></span><b>{s.clave}</b><small>{s.descripcion}</small>
              <em>{s.precio ? dinero(s.precio) : 'Gratis con tu compra'} · {s.duracion}</em>
            </button>
          ))}
        </div>
      )}

      <div className="dos-col">
        <section className="panel">
          <h2><Icono nombre="calendario" /> Agendar cita</h2>
          {!usuario ? (
            <div className="vacio"><p>Para agendar necesitas una cuenta de cliente.</p><div className="fila-botones centrado"><Link to="/ingresar" state={{ desde: '/taller', mensaje: 'Inicia sesión para agendar tu cita.' }} className="btn btn-primario">Ingresar</Link><Link to="/registro" state={{ desde: '/taller' }} className="btn btn-contorno">Crear cuenta</Link></div></div>
          ) : !esCliente ? <p className="nota">Las citas se agendan desde una cuenta de cliente.</p> : (
            <form onSubmit={enviar} noValidate className="form-vertical">
              <div className="grid-campos">
                <Campo etiqueta="Servicio" id="serv" error={errores.servicio}><select id="serv" value={f.servicio} onChange={set('servicio')}><option value="">Selecciona</option>{info?.servicios.map((s) => <option key={s.clave}>{s.clave}</option>)}</select></Campo>
                <Campo etiqueta="Fecha" id="fecha" error={errores.fecha}><input id="fecha" type="date" min={hoy()} value={f.fecha} onChange={set('fecha')} /></Campo>
              </div>
              {dispo?.cerrado && <Alerta tipo="aviso">El taller no atiende los domingos. Elige otro día.</Alerta>}
              {dispo && !dispo.cerrado && (
                <Campo etiqueta="Hora" error={errores.hora}>
                  <div className="chips">{dispo.horas.map((h) => <button type="button" key={h.hora} disabled={!h.libre} className={`chip-btn${f.hora === h.hora ? ' activo' : ''}`} onClick={() => setF((s) => ({ ...s, hora: h.hora }))}>{h.hora}{!h.libre && ' · lleno'}</button>)}</div>
                </Campo>
              )}
              <Campo etiqueta="Tu bicicleta (marca y modelo)" id="bici" error={errores.bicicleta}><input id="bici" value={f.bicicleta} onChange={set('bicicleta')} placeholder="Ej. Trek Marlin 5" /></Campo>
              <Campo etiqueta="Notas (opcional)" id="notas"><textarea id="notas" rows={3} value={f.notas} onChange={set('notas')} placeholder="Ruidos, golpes o lo que quieras que revisemos" /></Campo>
              <Alerta>{error}</Alerta>
              <button className="btn btn-primario btn-grande" disabled={enviando}>{enviando ? 'Agendando…' : 'Confirmar cita'}</button>
            </form>
          )}
        </section>

        <aside className="panel">
          <h2><Icono nombre="check" /> Mis citas</h2>
          {citas.length === 0 ? <p className="nota">Aún no tienes citas agendadas.</p> : (
            <ul className="citas">{citas.map((c) => (
              <li key={c.codigo} className={c.estado === 'Cancelada' ? 'inactivo' : ''}>
                <div><b>{c.servicio}</b><small>{fechaCorta(c.fecha)} · {c.hora} · {c.bicicleta}</small><small>{c.codigo}</small></div>
                <span className={`chip ${c.estado === 'Confirmada' ? 'chip-ok' : 'chip-suave'}`}>{c.estado}</span>
                {c.estado === 'Confirmada' && <button type="button" className="btn btn-peq btn-fantasma peligro" onClick={() => cancelar(c)}>Cancelar</button>}
              </li>))}</ul>
          )}
        </aside>
      </div>
    </div>
  );
}
