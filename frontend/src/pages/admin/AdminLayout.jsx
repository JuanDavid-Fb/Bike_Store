import { NavLink, Outlet } from 'react-router-dom';
import Icono from '../../components/Icono.jsx';

export default function AdminLayout() {
  const enlaces = [['/admin', 'Dashboard', 'grafico', true], ['/admin/productos', 'Productos', 'bici'], ['/admin/usuarios', 'Usuarios', 'usuarios']];
  return (
    <div className="contenedor admin">
      <aside className="admin-lado">
        <small className="etiqueta">Administración</small>
        <nav>{enlaces.map(([a, t, i, end]) => <NavLink key={a} to={a} end={end}><Icono nombre={i} tam={18} /> {t}</NavLink>)}</nav>
      </aside>
      <section className="admin-main"><Outlet /></section>
    </div>
  );
}
