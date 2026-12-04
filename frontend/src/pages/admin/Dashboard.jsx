import { useCallback, useEffect, useState } from 'react';
import Icono from '../../components/Icono.jsx';
import { Alerta, Campo, Cargando, Vacio } from '../../components/Comunes.jsx';
import { api } from '../../api/cliente.js';
import { dinero, entero, fecha, fechaCorta } from '../../utils/formato.js';
import { useToast } from '../../context/ToastContext.jsx';

const compacto = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '')} M` : n >= 1e3 ? `${Math.round(n / 1e3)} mil` : String(Math.round(n)));
const VACIO = { desde: '', hasta: '', categoria: '', umbral: '3' };

function Grafica({ datos }) {
  const W = 640, H = 220, P = { i: 64, d: 12, s: 14, b: 28 };
  const max = Math.max(...datos.map((d) => d.ventas), 1);
  const ancho = (W - P.i - P.d) / datos.length;
  const barra = Math.min(ancho * 0.6, 48);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="grafica" role="img" aria-label="Ventas por día">
      {[0, 0.5, 1].map((t) => { const y = H - P.b - t * (H - P.b - P.s); return <g key={t}><line x1={P.i} x2={W - P.d} y1={y} y2={y} className="g-linea" /><text x={P.i - 8} y={y + 4} textAnchor="end" className="g-txt">{compacto(max * t)}</text></g>; })}
      {datos.map((d, i) => {
        const h = (d.ventas / max) * (H - P.b - P.s); const x = P.i + i * ancho + (ancho - barra) / 2;
        return <g key={d.dia}><rect x={x} y={H - P.b - h} width={barra} height={h} rx="4" className="g-barra"><title>{`${fechaCorta(d.dia)}: ${dinero(d.ventas)} (${d.pedidos} pedidos)`}</title></rect>
          <text x={x + barra / 2} y={H - 8} textAnchor="middle" className="g-txt">{fechaCorta(d.dia)}</text></g>;
      })}
    </svg>
  );
}

/** HU-13: dashboard con filtros, KPI, gráficas, alertas de stock y exportación */
export default function Dashboard() {
  const avisar = useToast();
  const [f, setF] = useState(VACIO);
  const [aplicado, setAplicado] = useState(VACIO);
  const [d, setD] = useState(null);
  const [cats, setCats] = useState([]);
  const [error, setError] = useState('');
  const [exp, setExp] = useState('');

  useEffect(() => { api.get('/categorias').then(setCats).catch(() => {}); }, []);
  const cargar = useCallback((filtros) => {
    setError('');
    api.get('/admin/dashboard', filtros).then((r) => { setD(r); setAplicado(filtros); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { cargar(VACIO); }, [cargar]);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const exportar = async (formato) => {
    if (d?.sinDatos) { avisar('No hay información para exportar.', 'error'); return; }
    setExp(formato);
    try {
      const { blob, nombre } = await api.descargar('/admin/informes/exportar', { ...aplicado, formato });
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = nombre; a.click(); URL.revokeObjectURL(url);
      avisar('Informe generado correctamente.');
    } catch (e) { avisar(e.message, 'error'); } finally { setExp(''); }
  };

  const maxTop = Math.max(...(d?.masVendidos || []).map((p) => p.unidades), 1);
  return (
    <div>
      <header className="pagina-cab"><div><h1>Dashboard</h1><p className="sub">Ventas, productos más vendidos y alertas de existencias.</p></div>
        <div className="fila-botones">
          <button type="button" className="btn btn-contorno" onClick={() => exportar('xlsx')} disabled={!!exp}><Icono nombre="descarga" tam={18} /> {exp === 'xlsx' ? 'Generando…' : 'Excel'}</button>
          <button type="button" className="btn btn-contorno" onClick={() => exportar('pdf')} disabled={!!exp}><Icono nombre="descarga" tam={18} /> {exp === 'pdf' ? 'Generando…' : 'PDF'}</button>
        </div></header>

      <form className="panel filtros-panel" onSubmit={(e) => { e.preventDefault(); cargar(f); }}>
        <Campo etiqueta="Desde" id="desde"><input id="desde" type="date" value={f.desde} onChange={set('desde')} /></Campo>
        <Campo etiqueta="Hasta" id="hasta"><input id="hasta" type="date" value={f.hasta} onChange={set('hasta')} /></Campo>
        <Campo etiqueta="Categoría" id="cat"><select id="cat" value={f.categoria} onChange={set('categoria')}><option value="">Todas</option>{cats.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Stock bajo (≤)" id="umbral"><input id="umbral" type="number" min="0" value={f.umbral} onChange={set('umbral')} /></Campo>
        <div className="fila-botones"><button className="btn btn-primario">Aplicar</button><button type="button" className="btn btn-fantasma" onClick={() => { setF(VACIO); cargar(VACIO); }}>Limpiar</button></div>
      </form>

      <Alerta>{error}</Alerta>
      {!d && !error && <Cargando />}
      {d && (<>
        <div className="kpis">
          <div className="kpi"><small>Ventas totales</small><b>{dinero(d.ventas)}</b></div>
          <div className="kpi"><small>Pedidos</small><b>{entero(d.pedidosTotal)}</b></div>
          <div className="kpi"><small>Unidades vendidas</small><b>{entero(d.unidades)}</b></div>
          <div className="kpi"><small>Alertas de stock</small><b>{entero(d.alertas.length)}</b></div>
        </div>
        {d.sinDatos ? <Vacio icono="grafico" titulo="No hay información para el período o la categoría seleccionados." texto="Prueba con otro rango de fechas." /> : (
          <div className="dash-grid">
            <section className="panel span-2"><h2>Ventas por día</h2><Grafica datos={d.ventasPorDia} /></section>
            <section className="panel"><h2>Más vendidos</h2>
              <ol className="top">{d.masVendidos.map((p) => <li key={p.id_producto}><div><b>{p.nombre}</b><small>{p.categoria} · {dinero(p.ingresos)}</small></div><span className="barra"><i style={{ width: `${(p.unidades / maxTop) * 100}%` }} /></span><strong>{p.unidades}</strong></li>)}</ol></section>
            <section className="panel"><h2>Alertas de existencias</h2>
              {d.alertas.length === 0 ? <p className="nota">Todo el inventario está por encima del umbral.</p> :
                <ul className="alertas">{d.alertas.map((a) => <li key={a.id_producto}><div><b>{a.nombre}</b><small>{a.categoria}</small></div><span className={`chip ${a.existencias === 0 ? 'chip-error' : 'chip-aviso'}`}>{a.existencias === 0 ? 'Agotado' : `Stock bajo: ${a.existencias}`}</span></li>)}</ul>}</section>
            <section className="panel span-2"><h2>Pedidos</h2>
              <div className="tabla-scroll"><table className="tabla"><thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Pago</th><th className="num">Total</th></tr></thead>
                <tbody>{d.pedidos.map((p) => <tr key={p.numero_pedido}><td><b>{p.numero_pedido}</b></td><td>{fecha(p.fecha_pedido)}</td><td>{p.cliente}</td><td>{p.estado_pago}</td><td className="num">{dinero(p.total)}</td></tr>)}</tbody></table></div></section>
          </div>)}
      </>)}
    </div>
  );
}
