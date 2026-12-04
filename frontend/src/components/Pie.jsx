import { Link } from 'react-router-dom';
import Icono from './Icono.jsx';
import { Logo } from './Encabezado.jsx';

export default function Pie() {
  return (
    <footer className="pie">
      <div className="contenedor pie-grid">
        <div>
          <Logo claro />
          <p className="pie-texto">Bicicletas de montaña, ruta, gravel, urbanas y eléctricas, con accesorios, taller y asesoría real. Envío a todo el país.</p>
        </div>
        <div><h4>Tienda</h4><Link to="/tienda">Bicicletas</Link><Link to="/accesorios">Accesorios</Link><Link to="/taller">Taller</Link><Link to="/carrito">Carrito</Link></div>
        <div><h4>Cuenta</h4><Link to="/ingresar">Ingresar</Link><Link to="/registro">Crear cuenta</Link><Link to="/mis-pedidos">Mis pedidos</Link><Link to="/recuperar">Recuperar contraseña</Link></div>
        <div className="pie-contacto"><h4>Contacto</h4>
          <span><Icono nombre="correo" tam={16} /> atencion@bikestore.co</span>
          <span><Icono nombre="chat" tam={16} /> WhatsApp: escríbenos</span>
          <span><Icono nombre="telefono" tam={16} /> Lun a sáb · 8:00 a.m. – 6:00 p.m.</span></div>
      </div>
      <div className="contenedor pie-base"><span>© {new Date().getFullYear()} BIKESTORE · Proyecto didáctico SENA · ADSO</span><span>El pago es simulado: no se realizan cobros reales.</span></div>
    </footer>
  );
}
