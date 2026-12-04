import { Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Encabezado from './components/Encabezado.jsx';
import Pie from './components/Pie.jsx';
import RutaProtegida from './components/Rutas.jsx';
import Inicio from './pages/Inicio.jsx';
import Tienda from './pages/Tienda.jsx';
import Taller from './pages/Taller.jsx';
import Producto from './pages/Producto.jsx';
import Carrito from './pages/Carrito.jsx';
import Pago from './pages/Pago.jsx';
import Pedido from './pages/Pedido.jsx';
import MisPedidos from './pages/MisPedidos.jsx';
import { Ingresar, Registro, Recuperar, Restablecer } from './pages/Cuenta.jsx';
import { NoEncontrada, SinPermiso } from './pages/Otras.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Productos from './pages/admin/Productos.jsx';
import Usuarios from './pages/admin/Usuarios.jsx';
import { TemaProvider } from './context/TemaContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CarritoProvider } from './context/CarritoContext.jsx';

function Cuerpo() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const autenticacion = ['/ingresar', '/registro', '/recuperar'].includes(pathname) || pathname.startsWith('/restablecer');
  return (
    <>
      {!autenticacion && <Encabezado />}
      <div className="cuerpo">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/tienda" element={<Tienda />} />
          <Route path="/accesorios" element={<Tienda tipo="accesorio" />} />
          <Route path="/taller" element={<Taller />} />
          <Route path="/producto/:id" element={<Producto />} />
          <Route path="/ingresar" element={<Ingresar />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/recuperar" element={<Recuperar />} />
          <Route path="/restablecer/:token" element={<Restablecer />} />
          <Route element={<RutaProtegida rol="cliente" />}>
            <Route path="/carrito" element={<Carrito />} />
            <Route path="/pago" element={<Pago />} />
            <Route path="/pedido/:numero" element={<Pedido />} />
            <Route path="/mis-pedidos" element={<MisPedidos />} />
          </Route>
          <Route path="/admin" element={<RutaProtegida rol="administrador" />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="productos" element={<Productos />} />
              <Route path="usuarios" element={<Usuarios />} />
            </Route>
          </Route>
          <Route path="/sin-permiso" element={<SinPermiso />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </div>
      {!autenticacion && <Pie />}
    </>
  );
}

export default function App() {
  return (
    <TemaProvider><ToastProvider><AuthProvider><CarritoProvider><Cuerpo /></CarritoProvider></AuthProvider></ToastProvider></TemaProvider>
  );
}
