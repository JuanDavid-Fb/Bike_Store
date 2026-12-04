import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import TarjetaProducto from '../components/TarjetaProducto.jsx';
import { Revelar } from '../components/Revelar.jsx';
import { Cargando } from '../components/Comunes.jsx';
import { api, urlImagen } from '../api/cliente.js';
import visa from '../assets/pago-visa.png';
import mastercard from '../assets/pago-mastercard.png';
import pse from '../assets/pago-pse.png';
import nequi from '../assets/pago-nequi.png';
import daviplata from '../assets/pago-daviplata.png';
import addi from '../assets/pago-addi.png';
import sistecredito from '../assets/pago-sistecredito.png';
import portada from '../assets/portada-fondo.jpg';

const TERRENOS = [
  ['Montaña', 'Senderos, piedra suelta y bajadas técnicas'], ['Ruta', 'Carretera pavimentada y salidas largas'], ['Gravel', 'Destapado, viaje y mezcla de superficies'],
  ['Urbana', 'Ciclorruta diaria y trayectos al trabajo'], ['Eléctrica', 'Asistencia al pedaleo para llegar sin sudar'], ['BMX', 'Parque, rampas y trucos'],
];
const MEDIOS = [visa, mastercard, pse, nequi, daviplata, addi, sistecredito];

export default function Inicio() {
  const [bicis, setBicis] = useState(null);
  const [accesorios, setAccesorios] = useState(null);
  const [categorias, setCategorias] = useState([]);
  useEffect(() => {
    api.get('/productos', { tipo: 'bicicleta', limite: 48 }).then((r) => setBicis(r.productos)).catch(() => setBicis([]));
    api.get('/productos', { tipo: 'accesorio', limite: 4 }).then((r) => setAccesorios(r.productos)).catch(() => setAccesorios([]));
    api.get('/categorias').then(setCategorias).catch(() => {});
  }, []);
  const idDe = (n) => categorias.find((c) => c.nombre === n)?.id_categoria;
  const fotoDe = (n) => bicis?.find((b) => b.categoria === n)?.imagen;

  return (
    <>
      <section className="hero" style={{ '--portada': `url(${portada})` }}>
        <div className="contenedor hero-grid">
          <div className="hero-texto">
            <span className="etiqueta">Tienda online · Nueva temporada 2026</span>
            <h1>Bicicletas para cada <em>terreno</em></h1>
            <p>Ocho modelos armados y revisados en nuestro taller. Cada ficha muestra los componentes reales, los materiales de cada parte y qué tan bien responde la bicicleta en asfalto, grava, sendero o ciudad.</p>
            <div className="hero-cta">
              <Link to="/tienda" className="btn btn-primario btn-grande">Ver la tienda <Icono nombre="flecha" tam={18} /></Link>
              <Link to="/tienda?categoria=5" className="btn btn-contorno btn-grande">Conocer las eléctricas</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="contenedor servicios-wrap">
        <div className="servicios">
          <Link to="/tienda" className="servicio"><span><Icono nombre="camion" tam={24} /></span><div><b>Envíos gratis</b><small>A nivel nacional por compra de bicicletas</small></div></Link>
          <Link to="/taller" className="servicio"><span><Icono nombre="llave" tam={24} /></span><div><b>Servicio de taller</b><small>Mantenimiento y alistamiento de bicicletas</small><em>Agendar una cita <Icono nombre="flecha" tam={14} /></em></div></Link>
          <Link to="/taller" className="servicio"><span><Icono nombre="audifonos" tam={24} /></span><div><b>Asesoría</b><small>Acompañamos su compra para mayor satisfacción</small></div></Link>
        </div>
        <div className="contacto-franja">
          <div><Icono nombre="correo" tam={20} /><span><small>Correo</small><b>atencion@bikestore.co</b></span></div>
          <div><Icono nombre="chat" tam={20} /><span><small>WhatsApp</small><b>Escríbenos y te respondemos</b></span></div>
          <div><Icono nombre="telefono" tam={20} /><span><small>Teléfono</small><b>Lunes a sábado, 8:00 a.m. – 6:00 p.m.</b></span></div>
        </div>
      </div>

      <Revelar><section className="seccion contenedor">
        <div className="seccion-cab"><div><span className="etiqueta etiqueta-osca">Elige tu terreno</span><h2>Empieza por el terreno</h2><p className="sub">Elige dónde vas a rodar y te llevamos directo a esos modelos.</p></div></div>
        <div className="terrenos">
          {TERRENOS.map(([n, t]) => (
            <Link key={n} to={idDe(n) ? `/tienda?categoria=${idDe(n)}` : '/tienda'} className="terreno">
              <span className="terreno-foto">{fotoDe(n) && <img src={urlImagen(fotoDe(n))} alt="" loading="lazy" />}</span>
              <b>{n}</b><small>{t}</small>
            </Link>
          ))}
        </div>
      </section></Revelar>

      <section className="seccion seccion-suave">
        <div className="contenedor">
          <div className="seccion-cab">
            <div><span className="etiqueta etiqueta-osca">Tienda</span><h2>Bicicletas destacadas</h2></div>
            <Link to="/tienda" className="enlace-flecha">Ver todas <Icono nombre="flecha" tam={16} /></Link>
          </div>
          {bicis === null ? <Cargando /> : <div className="rejilla">{bicis.slice(0, 4).map((p, i) => <Revelar key={p.id_producto} retraso={i * 90}><TarjetaProducto p={p} /></Revelar>)}</div>}
        </div>
      </section>

      <section className="seccion contenedor">
        <div className="seccion-cab">
          <div><span className="etiqueta etiqueta-osca">Accesorios</span><h2>Rueda seguro y equipado</h2><p className="sub">Cascos, protección, luces, candados y herramientas.</p></div>
          <Link to="/accesorios" className="enlace-flecha">Ver todos los accesorios <Icono nombre="flecha" tam={16} /></Link>
        </div>
        {accesorios === null ? <Cargando /> : <div className="rejilla">{accesorios.map((p, i) => <Revelar key={p.id_producto} retraso={i * 90}><TarjetaProducto p={p} /></Revelar>)}</div>}
      </section>

      <section className="seccion seccion-suave">
        <div className="contenedor">
          <Revelar><div className="pagos">
            <div><span className="etiqueta etiqueta-osca">Medios de pago</span><h2>Paga como mejor te quede</h2><p>Tarjeta, cuotas o efectivo: elige la forma más cómoda para ti.</p><p className="nota">Hasta 24 cuotas · Addi y Sistecrédito aprueban sin tarjeta.</p></div>
            <div className="medios">{MEDIOS.map((m, i) => <span key={i}><img src={m} alt="" /></span>)}<span className="medio-texto"><Icono nombre="caja" tam={20} /> Efectivo</span></div>
          </div></Revelar>
        </div>
      </section>

      <section className="seccion contenedor">
        <div className="beneficios">
          <Revelar><div className="beneficio"><span><Icono nombre="camion" tam={26} /></span><h3>Envío a todo el país</h3><p>Despachamos tu bicicleta armada y revisada, lista para rodar.</p></div></Revelar>
          <Revelar retraso={90}><div className="beneficio"><span><Icono nombre="audifonos" tam={26} /></span><h3>Asesoría real</h3><p>Te ayudamos a elegir talla, tipo y componentes según cómo pedalees.</p></div></Revelar>
          <Revelar retraso={180}><div className="beneficio"><span><Icono nombre="escudo" tam={26} /></span><h3>Compra segura</h3><p>Tus datos viajan protegidos y las contraseñas se guardan cifradas.</p></div></Revelar>
        </div>
      </section>

      <Revelar><section className="contenedor llamado">
        <div><h2>¿Listo para tu próxima ruta?</h2><p>Crea tu cuenta, guarda tu carrito y compra en minutos.</p></div>
        <Link to="/tienda" className="btn btn-primario btn-grande">Explorar bicicletas <Icono nombre="flecha" tam={18} /></Link>
      </section></Revelar>
    </>
  );
}
