import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icono from './Icono.jsx';
import { urlImagen } from '../api/cliente.js';
import { dinero } from '../utils/formato.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCarrito } from '../context/CarritoContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useState } from 'react';
import Barras from './Barras.jsx';

/** Hook compartido: agregar al carrito exige sesión de cliente (HU-06) */
export function useAgregar() {
  const { usuario, esCliente } = useAuth();
  const { agregar } = useCarrito();
  const avisar = useToast();
  const ir = useNavigate();
  const ubicacion = useLocation();
  const [ocupado, setOcupado] = useState(false);
  const agregarProducto = async (producto, cantidad = 1) => {
    if (!usuario) {
      ir('/ingresar', { state: { desde: ubicacion.pathname + ubicacion.search, mensaje: 'Para agregar productos al carrito necesitas iniciar sesión.' } });
      return false;
    }
    if (!esCliente) { avisar('Solo las cuentas de cliente pueden comprar.', 'error'); return false; }
    setOcupado(true);
    try { await agregar(producto.id_producto, cantidad); avisar(`«${producto.nombre}» se agregó al carrito.`); return true; }
    catch (e) { avisar(e.message, 'error'); return false; }
    finally { setOcupado(false); }
  };
  return { agregarProducto, ocupado };
}

export const Disponibilidad = ({ existencias }) => (
  existencias <= 0
    ? <span className="disp disp-agotado">Agotado</span>
    : existencias <= 3
      ? <span className="disp disp-poco">Últimas {existencias} unidades</span>
      : <span className="disp disp-ok">Disponible · {existencias} unidades</span>
);

export const COLOR_CAT = { 'Montaña': '#1F7A5A', 'Ruta': '#C8102E', 'Gravel': '#E08A00', 'Urbana': '#2F6BE0', 'Eléctrica': '#7A3FD1', 'BMX': '#0E9AA7' };
export const descuento = (p) => (p.precio_anterior && p.precio_anterior > p.precio ? Math.round((1 - p.precio / p.precio_anterior) * 100) : 0);

export function Precio({ p, grande }) {
  return (
    <div className="precio-bloque">
      <strong className={grande ? 'precio precio-grande' : 'precio'}>{dinero(p.precio)}</strong>
      {descuento(p) > 0 && <><s className="antes">{dinero(p.precio_anterior)}</s><span className="oferta">-{descuento(p)}%</span></>}
    </div>
  );
}

export default function TarjetaProducto({ p }) {
  const { agregarProducto, ocupado } = useAgregar();
  const apt = p.detalle?.aptitud;
  const esBici = p.tipo === 'bicicleta';
  return (
    <article className="tarjeta-producto">
      <Link to={`/producto/${p.id_producto}`} className="tp-imagen" aria-label={`Ver ficha de ${p.nombre}`}>
        <img src={urlImagen(p.imagen)} alt={p.nombre} loading="lazy" />
        <span className="chip chip-cat"><i style={{ background: COLOR_CAT[p.categoria] || '#6B7A8C' }} />{p.categoria}</span>
      </Link>
      <div className="tp-cuerpo">
        <h3><Link to={`/producto/${p.id_producto}`}>{p.nombre}</Link></h3>
        <p className="tp-uso">{p.uso}</p>
        {esBici && apt ? <Barras aptitud={apt} claves={['Asfalto', 'Ciudad', 'Grava']} /> : p.detalle?.destacados && (
          <ul className="tp-puntos">{p.detalle.destacados.slice(0, 3).map((d) => <li key={d}><Icono nombre="check" tam={14} /> {d}</li>)}</ul>
        )}
        <div className="tp-precio">
          <Precio p={p} />
          <small>{p.tallas?.length ? `${p.tallas.length} tallas · ` : ''}{p.existencias > 0 ? `${p.existencias} unidades en bodega` : 'Agotado'}</small>
        </div>
        <div className="tp-botones">
          <Link to={`/producto/${p.id_producto}`} className="btn btn-suave btn-peq">Ver ficha</Link>
          <button type="button" className="btn btn-oscuro btn-peq" disabled={p.existencias <= 0 || ocupado} onClick={() => agregarProducto(p)}>
            <Icono nombre="bolsa" tam={16} /> Agregar
          </button>
        </div>
      </div>
    </article>
  );
}
