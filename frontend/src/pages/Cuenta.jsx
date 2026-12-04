import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import { Alerta, Campo, Cargando } from '../components/Comunes.jsx';
import { Logo } from '../components/Encabezado.jsx';
import { api } from '../api/cliente.js';
import { RE_CORREO } from '../utils/formato.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import portada from '../assets/portada-fondo.jpg';

function Marco({ titulo, sub, children, pie }) {
  return (
    <div className="auth">
      <aside className="auth-lado" style={{ '--portada': `url(${portada})` }}>
        <Logo claro />
        <div><h2>Rueda con estilo.<br />Compra con confianza.</h2><p>Crea tu cuenta para guardar tu carrito, pagar y seguir tus pedidos.</p></div>
      </aside>
      <main className="auth-form">
        <div className="auth-caja">
          <h1>{titulo}</h1><p className="sub">{sub}</p>
          {children}
          {pie && <p className="auth-pie">{pie}</p>}
        </div>
      </main>
    </div>
  );
}

function CampoClave({ id, etiqueta, valor, onCambio, error, ayuda, auto = 'current-password' }) {
  const [ver, setVer] = useState(false);
  return (
    <Campo etiqueta={etiqueta} id={id} error={error} ayuda={ayuda}>
      <div className="campo-clave">
        <input id={id} type={ver ? 'text' : 'password'} value={valor} onChange={onCambio} autoComplete={auto} />
        <button type="button" className="ojo" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}><Icono nombre="ojo" tam={18} /></button>
      </div>
    </Campo>
  );
}

const claveOk = (c) => c.length >= 8 && /[A-Za-z]/.test(c) && /\d/.test(c);

/** HU-04: inicio de sesión (el error no revela cuál dato falló; cuenta desactivada informa) */
export function Ingresar() {
  const { usuario, iniciarSesion, expirada } = useAuth();
  const { state } = useLocation();
  const ir = useNavigate();
  const [f, setF] = useState({ correo: '', clave: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (usuario) return <Navigate to={usuario.rol === 'administrador' ? '/admin' : '/'} replace />;

  const enviar = async (ev) => {
    ev.preventDefault();
    setError('');
    const er = {};
    if (!f.correo.trim()) er.correo = 'Escribe tu correo electrónico.';
    if (!f.clave) er.clave = 'Escribe tu contraseña.';
    setErrores(er);
    if (Object.keys(er).length) { setError('Complete todos los campos obligatorios.'); return; }
    setEnviando(true);
    try {
      const u = await iniciarSesion(f.correo, f.clave);
      ir(u.rol === 'administrador' ? '/admin' : (state?.desde || '/'), { replace: true });
    } catch (e) { setError(e.message); setErrores(e.errores || {}); }
    finally { setEnviando(false); }
  };

  return (
    <Marco titulo="Bienvenido de nuevo" sub="Ingresa con tu correo y contraseña." pie={<>¿Aún no tienes cuenta? <Link to="/registro" state={state}>Crear cuenta</Link></>}>
      <Alerta tipo="aviso">{state?.mensaje}</Alerta>
      <Alerta tipo="aviso">{expirada && 'Tu sesión expiró. Inicia sesión de nuevo.'}</Alerta>
      <form onSubmit={enviar} noValidate className="form-vertical">
        <Campo etiqueta="Correo electrónico" id="correo" error={errores.correo}><input id="correo" type="email" autoComplete="email" value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} /></Campo>
        <CampoClave id="clave" etiqueta="Contraseña" valor={f.clave} onCambio={(e) => setF({ ...f, clave: e.target.value })} error={errores.clave} />
        <Alerta>{error}</Alerta>
        <button type="submit" className="btn btn-primario btn-grande ancho" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
        <Link to="/recuperar" className="enlace centrado-txt">¿Olvidaste tu contraseña?</Link>
      </form>
    </Marco>
  );
}

/** HU-03: registro con validación de campos, correo y contraseña */
export function Registro() {
  const { usuario, iniciarSesion } = useAuth();
  const { state } = useLocation();
  const ir = useNavigate();
  const avisar = useToast();
  const [f, setF] = useState({ nombre: '', correo: '', clave: '', clave2: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (usuario) return <Navigate to="/" replace />;

  const enviar = async (ev) => {
    ev.preventDefault();
    setError('');
    const er = {};
    if (!f.nombre.trim()) er.nombre = 'Escribe tu nombre.';
    if (!f.correo.trim()) er.correo = 'Escribe tu correo electrónico.';
    else if (!RE_CORREO.test(f.correo.trim())) er.correo = 'Ingrese un correo electrónico válido.';
    if (!f.clave) er.clave = 'Escribe una contraseña.';
    else if (!claveOk(f.clave)) er.clave = 'Mínimo 8 caracteres, con letras y números.';
    if (!f.clave2) er.clave2 = 'Repite la contraseña.';
    else if (f.clave2 !== f.clave) er.clave2 = 'Las contraseñas no coinciden.';
    setErrores(er);
    if (Object.keys(er).length) { setError(!f.nombre.trim() || !f.correo.trim() || !f.clave ? 'Complete todos los campos obligatorios.' : 'Revise los campos marcados.'); return; }
    setEnviando(true);
    try {
      await api.post('/auth/registro', { nombre: f.nombre, correo: f.correo, clave: f.clave });
      await iniciarSesion(f.correo, f.clave);
      avisar('Registro exitoso. ¡Bienvenido a BIKESTORE!');
      ir(state?.desde || '/', { replace: true });
    } catch (e) { setError(e.message); setErrores(e.errores || {}); }
    finally { setEnviando(false); }
  };

  return (
    <Marco titulo="Crea tu cuenta" sub="Solo toma un minuto." pie={<>¿Ya tienes cuenta? <Link to="/ingresar" state={state}>Ingresar</Link></>}>
      <form onSubmit={enviar} noValidate className="form-vertical">
        <Campo etiqueta="Nombre completo" id="nombre" error={errores.nombre}><input id="nombre" autoComplete="name" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Campo>
        <Campo etiqueta="Correo electrónico" id="correo" error={errores.correo}><input id="correo" type="email" autoComplete="email" value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} /></Campo>
        <CampoClave id="clave" etiqueta="Contraseña" valor={f.clave} onCambio={(e) => setF({ ...f, clave: e.target.value })} error={errores.clave} ayuda="Mínimo 8 caracteres, con letras y números." auto="new-password" />
        <CampoClave id="clave2" etiqueta="Repite la contraseña" valor={f.clave2} onCambio={(e) => setF({ ...f, clave2: e.target.value })} error={errores.clave2} auto="new-password" />
        <Alerta>{error}</Alerta>
        <button type="submit" className="btn btn-primario btn-grande ancho" disabled={enviando}>{enviando ? 'Creando cuenta…' : 'Crear cuenta'}</button>
      </form>
    </Marco>
  );
}

/** HU-05 paso 1: solicitar el enlace de recuperación */
export function Recuperar() {
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (ev) => {
    ev.preventDefault();
    setError('');
    if (!correo.trim()) { setError('Escriba el correo electrónico con el que creó su cuenta.'); return; }
    if (!RE_CORREO.test(correo.trim())) { setError('Ingrese un correo electrónico válido.'); return; }
    setEnviando(true);
    try { setResultado(await api.post('/auth/recuperar', { correo })); }
    catch (e) { setError(e.message); }
    finally { setEnviando(false); }
  };

  return (
    <Marco titulo="Recupera tu contraseña" sub="Te enviaremos un enlace para crear una nueva." pie={<Link to="/ingresar">Volver a ingresar</Link>}>
      {resultado ? (
        <div className="form-vertical">
          <Alerta tipo="ok">{resultado.mensaje}</Alerta>
          <p className="nota">El enlace vale 15 minutos y solo se puede usar una vez.</p>
          {resultado.enlaceDemo && (
            <div className="demo">
              <b>Modo demostración</b>
              <span>Sin servidor de correo configurado, abre el enlace desde aquí:</span>
              <a href={resultado.enlaceDemo} className="btn btn-primario">Crear contraseña nueva</a>
            </div>
          )}
          <button type="button" className="btn btn-fantasma" onClick={() => setResultado(null)}>Usar otro correo</button>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="form-vertical">
          <Campo etiqueta="Correo electrónico" id="correo" error={error}><input id="correo" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} /></Campo>
          <button type="submit" className="btn btn-primario btn-grande ancho" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviarme el enlace'}</button>
        </form>
      )}
    </Marco>
  );
}

/** HU-05 paso 2: definir la contraseña nueva desde el enlace (único, con vigencia limitada) */
export function Restablecer() {
  const { token } = useParams();
  const ir = useNavigate();
  const avisar = useToast();
  const [estado, setEstado] = useState('validando');
  const [mensaje, setMensaje] = useState('');
  const [f, setF] = useState({ clave: '', clave2: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.get(`/auth/enlace/${token}`).then(() => setEstado('valido')).catch((e) => { setMensaje(e.message); setEstado('invalido'); });
  }, [token]);

  const enviar = async (ev) => {
    ev.preventDefault();
    setError('');
    const er = {};
    if (!claveOk(f.clave)) er.clave = 'Mínimo 8 caracteres, con letras y números.';
    if (!f.clave2 || f.clave2 !== f.clave) er.clave2 = f.clave2 ? 'Las contraseñas no coinciden.' : 'Repite la contraseña.';
    setErrores(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    try {
      await api.post('/auth/restablecer', { token, clave: f.clave });
      avisar('Contraseña actualizada correctamente. Ya puedes iniciar sesión.');
      ir('/ingresar', { replace: true });
    } catch (e) {
      if (e.estado === 400 && !e.errores?.clave) { setMensaje(e.message); setEstado('invalido'); } else { setError(e.message); setErrores(e.errores || {}); }
    } finally { setEnviando(false); }
  };

  return (
    <Marco titulo="Crea tu contraseña nueva" sub="Elige una contraseña que no hayas usado antes." pie={<Link to="/ingresar">Volver a ingresar</Link>}>
      {estado === 'validando' && <Cargando texto="Verificando enlace…" />}
      {estado === 'invalido' && (
        <div className="form-vertical">
          <Alerta>{mensaje}</Alerta>
          <Link to="/recuperar" className="btn btn-primario btn-grande ancho">Solicitar un nuevo enlace</Link>
        </div>
      )}
      {estado === 'valido' && (
        <form onSubmit={enviar} noValidate className="form-vertical">
          <CampoClave id="clave" etiqueta="Contraseña nueva" valor={f.clave} onCambio={(e) => setF({ ...f, clave: e.target.value })} error={errores.clave} ayuda="Mínimo 8 caracteres, con letras y números." auto="new-password" />
          <CampoClave id="clave2" etiqueta="Repite la contraseña" valor={f.clave2} onCambio={(e) => setF({ ...f, clave2: e.target.value })} error={errores.clave2} auto="new-password" />
          <Alerta>{error}</Alerta>
          <button type="submit" className="btn btn-primario btn-grande ancho" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar contraseña nueva'}</button>
        </form>
      )}
    </Marco>
  );
}
