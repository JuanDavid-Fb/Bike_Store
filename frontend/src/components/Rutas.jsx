import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Cargando } from './Comunes.jsx';

/** Protege rutas: exige sesión y, opcionalmente, un rol (RF-30). El servidor vuelve a verificarlo en cada petición */
export default function RutaProtegida({ rol }) {
  const { usuario, cargando } = useAuth();
  const ubicacion = useLocation();
  if (cargando) return <Cargando texto="Verificando sesión…" />;
  if (!usuario) return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname, mensaje: 'Inicia sesión para continuar.' }} />;
  if (rol && usuario.rol !== rol) return <Navigate to="/sin-permiso" replace />;
  return <Outlet />;
}
