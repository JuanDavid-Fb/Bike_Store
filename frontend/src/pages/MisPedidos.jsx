import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cargando, Vacio, Alerta } from '../components/Comunes.jsx';
import { api } from '../api/cliente.js';
import { dinero, fecha } from '../utils/formato.js';

export default function MisPedidos() {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/pedidos').then(setLista).catch((e) => setError(e.message)); }, []);
  return (
    <div className="contenedor pagina estrecho">
      <header className="pagina-cab"><div><h1>Mis pedidos</h1><p className="sub">Tu historial de compras.</p></div></header>
      <Alerta>{error}</Alerta>
      {!lista && !error ? <Cargando /> : lista && (lista.length === 0 ? (
        <Vacio icono="caja" titulo="Aún no tienes pedidos." texto="Cuando compres, verás aquí tus comprobantes." accion={<Link to="/tienda" className="btn btn-primario">Ir al catálogo</Link>} />
      ) : (
        <ul className="pedidos">
          {lista.map((p) => (
            <li key={p.numero_pedido}>
              <Link to={`/pedido/${p.numero_pedido}`}>
                <div><b>{p.numero_pedido}</b><small>{fecha(p.fecha_pedido)}</small></div>
                <span className={`chip ${p.estado_pago === 'Aprobado' ? 'chip-ok' : 'chip-aviso'}`}>{p.estado_pago}</span>
                <strong className="precio">{dinero(p.total)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
