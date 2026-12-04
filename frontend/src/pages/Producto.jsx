import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import Barras from '../components/Barras.jsx';
import { Cantidad, Cargando, Migas, Vacio } from '../components/Comunes.jsx';
import { Disponibilidad, Precio, COLOR_CAT, useAgregar } from '../components/TarjetaProducto.jsx';
import { api, urlImagen } from '../api/cliente.js';

/** HU-01: ficha del producto con imagen, precio, descripción, disponibilidad y detalle técnico */
export default function Producto() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const { agregarProducto, ocupado } = useAgregar();

  useEffect(() => {
    setP(null); setError(''); setCantidad(1);
    api.get(`/productos/${id}`).then(setP).catch((e) => setError(e.message));
  }, [id]);

  if (error) return (
    <div className="contenedor pagina"><Vacio icono="alerta" titulo="El producto no está disponible." texto="Puede que se haya retirado del catálogo."
      accion={<Link to="/tienda" className="btn btn-primario">Volver al catálogo</Link>} /></div>
  );
  if (!p) return <div className="contenedor pagina"><Cargando /></div>;
  const esBici = p.tipo === 'bicicleta';
  const d = p.detalle || {};
  const base = esBici ? { t: 'Bicicletas', a: '/tienda' } : { t: 'Accesorios', a: '/accesorios' };

  return (
    <div className="contenedor pagina">
      <Migas items={[{ t: 'Inicio', a: '/' }, base, { t: p.categoria, a: `${base.a}?categoria=${p.id_categoria}` }, { t: p.nombre }]} />
      <div className="detalle">
        <div className="detalle-imagen"><img src={urlImagen(p.imagen)} alt={p.nombre} /></div>
        <div className="detalle-info">
          <span className="chip chip-cat"><i style={{ background: COLOR_CAT[p.categoria] || '#6B7A8C' }} />{p.categoria}</span>
          <h1>{p.nombre}</h1>
          {p.marca && <small className="marca">{p.marca}{d.anio ? ` · ${d.anio}` : ''}{d.colores?.length ? ` · ${d.colores.join(', ')}` : ''}</small>}
          <p className="detalle-uso">{p.uso}</p>
          <div className="detalle-precio"><Precio p={p} grande /><Disponibilidad existencias={p.existencias} /></div>
          {p.tallas.length > 0 && <div className="tallas-lista"><b>Tallas</b>{p.tallas.map((t) => <span key={t}>{t}</span>)}</div>}
          <div className="detalle-compra">
            <Cantidad valor={cantidad} max={p.existencias} onCambiar={setCantidad} deshabilitado={p.existencias <= 0} />
            <button type="button" className="btn btn-primario btn-grande" disabled={p.existencias <= 0 || ocupado} onClick={() => agregarProducto(p, cantidad)}>
              <Icono nombre="bolsa" tam={18} /> {p.existencias <= 0 ? 'Agotado' : 'Agregar al carrito'}
            </button>
          </div>
          <ul className="detalle-lista">
            <li><Icono nombre="camion" tam={18} /> {esBici ? 'Envío gratis a nivel nacional' : 'Envío a todo el país'}</li>
            <li><Icono nombre="llave" tam={18} /> {esBici ? 'Armada y con primer ajuste en taller' : 'Garantía: ' + (d.garantia || 'según fabricante')}</li>
            <li><Icono nombre="audifonos" tam={18} /> Asesoría para elegir tu talla</li>
          </ul>
        </div>
      </div>

      <div className="ficha-grid">
        <section className="panel"><h2>Descripción</h2><p className="detalle-desc">{p.descripcion}</p>
          {d.destacados && <ul className="tp-puntos grande">{d.destacados.map((x) => <li key={x}><Icono nombre="check" tam={16} /> {x}</li>)}</ul>}
          {esBici && d.garantia && <p className="nota"><b>Garantía:</b> {d.garantia}</p>}
        </section>
        {esBici && d.aptitud && <section className="panel"><h2>¿Para qué terreno sirve?</h2><Barras aptitud={d.aptitud} /></section>}
        {esBici && d.componentes && (
          <section className="panel span-2"><h2>Componentes</h2>
            <dl className="comp">{Object.entries(d.componentes).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
        )}
        {esBici && d.materiales && (
          <section className="panel span-2"><h2>Materiales y por qué importan</h2>
            <ul className="materiales">{d.materiales.map((m) => <li key={m.p}><b>{m.p}</b><span>{m.m}</span><p>{m.n}</p></li>)}</ul></section>
        )}
      </div>
    </div>
  );
}
