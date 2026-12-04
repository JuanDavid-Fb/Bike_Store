import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Icono from './Icono.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCarrito } from '../context/CarritoContext.jsx';
import { useTema } from '../context/TemaContext.jsx';

/** Bicicleta vista desde arriba: hace de la "I" en BIKESTORE */
const BiciArriba = () => (
  <svg className="logo-i" viewBox="0 0 40 56" aria-hidden="true">
    <path className="logo-manubrio" d="M5 18C1 18 1 5 9 5H31C39 5 39 18 35 18" fill="none" strokeWidth="5" strokeLinecap="round" />
    <rect x="17" y="5" width="6" height="14" rx="3" fill="currentColor" />
    <rect x="10" y="17" width="20" height="6" rx="3" fill="currentColor" />
    <rect x="14" y="21" width="12" height="33" rx="6" fill="currentColor" />
    <circle cx="20" cy="12" r="2.6" className="logo-punto" />
  </svg>
);

export const Logo = ({ claro }) => (
  <Link to="/" className={`logo${claro ? ' logo-claro' : ''}`} aria-label="BIKESTORE, inicio">
    <span className="logo-palabra" aria-hidden="true">B<BiciArriba />KE<b>STORE</b></span>
  </Link>
);

export default function Encabezado() {
  const { usuario, esAdmin, esCliente, cerrarSesion } = useAuth();
  const { carrito } = useCarrito();
  const { tema, alternar } = useTema();
  const [menu, setMenu] = useState(false);
  const [menuUsuario, setMenuUsuario] = useState(false);
  const ir = useNavigate();
  const cerrar = () => { setMenu(false); setMenuUsuario(false); };
  const salir = () => { cerrarSesion(); cerrar(); ir('/'); };

  return (
    <header className="encabezado">
      <div className="contenedor encabezado-fila">
        <Logo />
        <nav className={`nav${menu ? ' abierto' : ''}`} aria-label="Principal">
          <NavLink to="/" end onClick={cerrar}>Inicio</NavLink>
          <NavLink to="/tienda" onClick={cerrar}>Bicicletas</NavLink>
          <NavLink to="/accesorios" onClick={cerrar}>Accesorios</NavLink>
          <NavLink to="/taller" onClick={cerrar}>Taller</NavLink>
          {esCliente && <NavLink to="/mis-pedidos" onClick={cerrar}>Mis pedidos</NavLink>}
          {esAdmin && <NavLink to="/admin" onClick={cerrar}>Administración</NavLink>}
        </nav>
        <div className="acciones">
          <button type="button" className="btn-icono" onClick={alternar} aria-label={tema === 'oscuro' ? 'Activar modo claro' : 'Activar modo oscuro'} title="Cambiar tema">
            <Icono nombre={tema === 'oscuro' ? 'sol' : 'luna'} />
          </button>
          {!esAdmin && (
            <Link to="/carrito" className="btn-icono carrito-btn" aria-label={`Carrito, ${carrito.unidades} productos`} onClick={cerrar}>
              <Icono nombre="bolsa" />
              {carrito.unidades > 0 && <span className="insignia">{carrito.unidades}</span>}
            </Link>
          )}
          {usuario ? (
            <div className="usuario-menu">
              <button type="button" className="usuario-btn" onClick={() => setMenuUsuario((v) => !v)} aria-expanded={menuUsuario}>
                <span className="avatar">{usuario.nombre.trim()[0]?.toUpperCase()}</span>
                <span className="usuario-nombre">{usuario.nombre.split(' ')[0]}</span>
                <Icono nombre="abajo" tam={16} />
              </button>
              {menuUsuario && (
                <div className="desplegable" onMouseLeave={() => setMenuUsuario(false)}>
                  <div className="desplegable-cab"><b>{usuario.nombre}</b><small>{usuario.correo}</small><span className="chip chip-suave">{usuario.rol}</span></div>
                  {esAdmin && <Link to="/admin" onClick={cerrar}><Icono nombre="grafico" tam={16} /> Panel de administración</Link>}
                  {esCliente && <Link to="/mis-pedidos" onClick={cerrar}><Icono nombre="caja" tam={16} /> Mis pedidos</Link>}
                  <button type="button" onClick={salir}><Icono nombre="salir" tam={16} /> Cerrar sesión</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/ingresar" className="btn btn-fantasma btn-peq" onClick={cerrar}>Ingresar</Link>
              <Link to="/registro" className="btn btn-primario btn-peq ocultar-movil" onClick={cerrar}>Crear cuenta</Link>
            </>
          )}
          <button type="button" className="btn-icono menu-btn" onClick={() => setMenu((v) => !v)} aria-label="Abrir menú" aria-expanded={menu}><Icono nombre={menu ? 'x' : 'menu'} /></button>
        </div>
      </div>
    </header>
  );
}
