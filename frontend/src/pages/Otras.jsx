import { Link } from 'react-router-dom';
import { Vacio } from '../components/Comunes.jsx';

export const NoEncontrada = () => (
  <div className="contenedor pagina"><Vacio icono="ayuda" titulo="Página no encontrada" texto="La dirección que buscas no existe." accion={<Link to="/" className="btn btn-primario">Ir al inicio</Link>} /></div>
);
export const SinPermiso = () => (
  <div className="contenedor pagina"><Vacio icono="escudo" titulo="No tiene permisos para acceder a esta funcionalidad." texto="Esta sección es solo para administradores." accion={<Link to="/" className="btn btn-primario">Ir al inicio</Link>} /></div>
);
