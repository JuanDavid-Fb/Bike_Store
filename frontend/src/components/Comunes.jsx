import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icono from './Icono.jsx';

export const Cargando = ({ texto = 'Cargando…' }) => (
  <div className="cargando" role="status"><span className="spinner" /><span>{texto}</span></div>
);

export const Vacio = ({ icono = 'caja', titulo, texto, accion }) => (
  <div className="vacio">
    <span className="vacio-ico"><Icono nombre={icono} tam={30} /></span>
    <h3>{titulo}</h3>
    {texto && <p>{texto}</p>}
    {accion}
  </div>
);

export const Alerta = ({ tipo = 'error', children }) => children ? (
  <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
    <Icono nombre={tipo === 'ok' ? 'check' : 'alerta'} tam={18} /><div>{children}</div>
  </div>
) : null;

/** Campo con etiqueta y mensaje de error */
export function Campo({ etiqueta, error, ayuda, children, id }) {
  return (
    <div className={`campo${error ? ' campo-error' : ''}`}>
      {etiqueta && <label htmlFor={id}>{etiqueta}</label>}
      {children}
      {ayuda && !error && <small className="ayuda">{ayuda}</small>}
      {error && <small className="error" role="alert">{error}</small>}
    </div>
  );
}

export function Modal({ titulo, onCerrar, children, ancho = 560 }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar();
    document.addEventListener('keydown', tecla);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = ''; };
  }, [onCerrar]);
  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }}>
        <header className="modal-cab"><h2>{titulo}</h2>
          <button type="button" className="btn-icono" onClick={onCerrar} aria-label="Cerrar"><Icono nombre="x" tam={18} /></button></header>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>
  );
}

export function Cantidad({ valor, max, onCambiar, deshabilitado }) {
  return (
    <div className="cantidad" role="group" aria-label="Cantidad">
      <button type="button" onClick={() => onCambiar(valor - 1)} disabled={deshabilitado || valor <= 1} aria-label="Disminuir"><Icono nombre="menos" tam={16} /></button>
      <span aria-live="polite">{valor}</span>
      <button type="button" onClick={() => onCambiar(valor + 1)} disabled={deshabilitado || (max != null && valor >= max)} aria-label="Aumentar"><Icono nombre="mas" tam={16} /></button>
    </div>
  );
}

export const Migas = ({ items }) => (
  <nav className="migas" aria-label="Ruta de navegación">
    {items.map((it, i) => (it.a ? <span key={i}><Link to={it.a}>{it.t}</Link><i>/</i></span> : <span key={i} aria-current="page">{it.t}</span>))}
  </nav>
);
