import { Link, useNavigate } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import { Alerta, Cantidad, Cargando, Vacio } from '../components/Comunes.jsx';
import { urlImagen } from '../api/cliente.js';
import { dinero } from '../utils/formato.js';
import { useCarrito } from '../context/CarritoContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/** HU-07: ver el resumen, cambiar cantidades y quitar productos. El carrito queda guardado en la cuenta */
export default function Carrito() {
  const { usuario, esAdmin } = useAuth();
  const { carrito, cargando, modificar, quitar } = useCarrito();
  const avisar = useToast();
  const ir = useNavigate();

  if (!usuario) return (
    <div className="contenedor pagina"><Vacio icono="bolsa" titulo="Inicia sesión para ver tu carrito" texto="Tu carrito se guarda en tu cuenta y lo recuperas cuando vuelvas."
      accion={<div className="fila-botones"><Link to="/ingresar" state={{ desde: '/carrito' }} className="btn btn-primario">Ingresar</Link><Link to="/registro" className="btn btn-contorno">Crear cuenta</Link></div>} /></div>
  );
  if (esAdmin) return <div className="contenedor pagina"><Vacio icono="alerta" titulo="Las cuentas de administrador no compran" texto="Usa una cuenta de cliente para probar el carrito." /></div>;

  const cambiar = async (i, n) => { try { await modificar(i.id_producto, n); } catch (e) { avisar(e.message, 'error'); } };
  const sacar = async (i) => { try { await quitar(i.id_producto); avisar(`«${i.nombre}» se quitó del carrito.`); } catch (e) { avisar(e.message, 'error'); } };

  return (
    <div className="contenedor pagina">
      <header className="pagina-cab"><div><h1>Tu carrito</h1><p className="sub">Revisa tu pedido antes de pagar.</p></div></header>
      {carrito.avisos.map((a) => <Alerta key={a} tipo="aviso">{a}</Alerta>)}
      {cargando && carrito.items.length === 0 ? <Cargando /> : carrito.items.length === 0 ? (
        <Vacio icono="bolsa" titulo="Tu carrito está vacío." texto="Agrega una bicicleta para empezar tu compra." accion={<Link to="/tienda" className="btn btn-primario">Ir al catálogo</Link>} />
      ) : (
        <div className="dos-col">
          <ul className="lista-carrito">
            {carrito.items.map((i) => (
              <li key={i.id_producto} className="item-carrito">
                <Link to={`/producto/${i.id_producto}`} className="ic-img"><img src={urlImagen(i.imagen)} alt={i.nombre} /></Link>
                <div className="ic-info">
                  <span className="chip chip-suave">{i.categoria}</span>
                  <Link to={`/producto/${i.id_producto}`} className="ic-nombre">{i.nombre}</Link>
                  <small>Precio unitario: {dinero(i.precio)} · {i.existencias} disponibles</small>
                </div>
                <Cantidad valor={i.cantidad} max={i.existencias} onCambiar={(n) => cambiar(i, n)} />
                <strong className="precio ic-sub">{dinero(i.subtotal)}</strong>
                <button type="button" className="btn-icono peligro" onClick={() => sacar(i)} aria-label={`Quitar ${i.nombre}`}><Icono nombre="basura" tam={18} /></button>
              </li>
            ))}
          </ul>
          <aside className="resumen">
            <h2>Resumen del pedido</h2>
            <dl>
              <div><dt>Productos</dt><dd>{carrito.unidades}</dd></div>
              <div><dt>Envío</dt><dd className="verde">Gratis</dd></div>
              <div className="total"><dt>Total</dt><dd>{dinero(carrito.total)}</dd></div>
            </dl>
            <button type="button" className="btn btn-primario btn-grande ancho" onClick={() => ir('/pago')}>Continuar al pago <Icono nombre="flecha" tam={18} /></button>
            <Link to="/tienda" className="btn btn-fantasma ancho">Seguir comprando</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
