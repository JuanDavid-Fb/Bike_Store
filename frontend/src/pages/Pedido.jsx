import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import { Cargando, Vacio } from '../components/Comunes.jsx';
import { api } from '../api/cliente.js';
import { dinero, fecha } from '../utils/formato.js';

/** HU-09: comprobante de compra con número de pedido, productos, total, dirección y fecha */
export default function Pedido() {
  const { numero } = useParams();
  const { state } = useLocation();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/pedidos/${numero}`).then(setP).catch((e) => setError(e.message)); }, [numero]);

  if (error) return <div className="contenedor pagina"><Vacio icono="alerta" titulo={error} accion={<Link to="/mis-pedidos" className="btn btn-primario">Ver mis pedidos</Link>} /></div>;
  if (!p) return <div className="contenedor pagina"><Cargando /></div>;

  return (
    <div className="contenedor pagina estrecho">
      {state?.nuevo && (
        <div className="exito"><span><Icono nombre="check" tam={30} /></span><h1>¡Gracias por tu compra!</h1><p>Tu pedido quedó registrado. Guarda este comprobante.</p></div>
      )}
      <article className="comprobante">
        <header>
          <div><small>Pedido</small><h2>{p.numero_pedido}</h2></div>
          <span className={`chip ${p.estado_pago === 'Aprobado' ? 'chip-ok' : 'chip-aviso'}`}>{p.estado_pago}</span>
        </header>
        <dl className="datos">
          <div><dt>Fecha</dt><dd>{fecha(p.fecha_pedido)}</dd></div>
          <div><dt>Medio de pago</dt><dd>{p.metodo_pago} · {p.referencia}</dd></div>
          <div className="span-2"><dt>Dirección de envío</dt><dd>{p.direccion_envio}</dd></div>
        </dl>
        <table className="tabla tabla-simple">
          <thead><tr><th>Producto</th><th className="num">Cant.</th><th className="num">Precio</th><th className="num">Subtotal</th></tr></thead>
          <tbody>{p.items.map((i) => <tr key={i.id_producto}><td>{i.nombre}</td><td className="num">{i.cantidad}</td><td className="num">{dinero(i.precio_unitario)}</td><td className="num">{dinero(i.cantidad * i.precio_unitario)}</td></tr>)}</tbody>
          <tfoot><tr><td colSpan={3}>Total</td><td className="num">{dinero(p.total)}</td></tr></tfoot>
        </table>
      </article>
      <div className="fila-botones centrado no-imprimir">
        <button type="button" className="btn btn-contorno" onClick={() => window.print()}><Icono nombre="imprimir" tam={18} /> Imprimir comprobante</button>
        <Link to="/tienda" className="btn btn-primario">Seguir comprando</Link>
      </div>
    </div>
  );
}
