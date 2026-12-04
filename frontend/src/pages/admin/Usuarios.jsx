import { useCallback, useEffect, useState } from 'react';
import Icono from '../../components/Icono.jsx';
import { Alerta, Cargando, Vacio } from '../../components/Comunes.jsx';
import { api } from '../../api/cliente.js';
import { fechaCorta } from '../../utils/formato.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function Usuarios() {
  const { usuario } = useAuth();
  const avisar = useToast();
  const [q, setQ] = useState(''); const [rol, setRol] = useState(''); const [estado, setEstado] = useState('');
  const [lista, setLista] = useState(null); const [error, setError] = useState('');

  const cargar = useCallback(() => {
    api.get('/admin/usuarios', { q, rol, estado }).then((r) => { setLista(r); setError(''); }).catch((e) => setError(e.message));
  }, [q, rol, estado]);
  useEffect(() => { const t = setTimeout(cargar, 250); return () => clearTimeout(t); }, [cargar]);

  const accion = async (promesa) => { try { const r = await promesa; avisar(r.mensaje); } catch (e) { avisar(e.message, 'error'); } cargar(); };

  return (
    <div>
      <header className="pagina-cab"><div><h1>Usuarios</h1><p className="sub">Asigna roles y activa o desactiva cuentas.</p></div></header>
      <div className="filtros panel">
        <label className="buscador"><Icono nombre="buscar" tam={18} /><input placeholder="Buscar por nombre o correo…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" /></label>
        <select value={rol} onChange={(e) => setRol(e.target.value)} aria-label="Rol"><option value="">Todos los roles</option><option value="cliente">Cliente</option><option value="administrador">Administrador</option></select>
        <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado"><option value="">Todos los estados</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select>
      </div>
      <Alerta>{error}</Alerta>
      {!lista && !error ? <Cargando /> : lista && (lista.length === 0 ? <Vacio icono="usuarios" titulo="No se encontraron usuarios." /> : (
        <div className="panel tabla-scroll"><table className="tabla">
          <thead><tr><th>Usuario</th><th>Rol</th><th>Registro</th><th>Estado</th><th /></tr></thead>
          <tbody>{lista.map((u) => {
            const yo = u.id_usuario === usuario.id;
            return (
              <tr key={u.id_usuario} className={u.activo ? '' : 'inactivo'}>
                <td><b>{u.nombre}{yo && ' (tú)'}</b><small className="bloque">{u.correo}</small></td>
                <td><select value={u.rol} disabled={yo} aria-label={`Rol de ${u.nombre}`} onChange={(e) => accion(api.patch(`/admin/usuarios/${u.id_usuario}/rol`, { rol: e.target.value }))}><option value="cliente">Cliente</option><option value="administrador">Administrador</option></select></td>
                <td>{fechaCorta(u.creado_en)}</td>
                <td><span className={`chip ${u.activo ? 'chip-ok' : 'chip-suave'}`}>{u.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td className="acc"><button className={`btn btn-peq ${u.activo ? 'btn-fantasma peligro' : 'btn-contorno'}`} disabled={yo} onClick={() => { if (!u.activo || window.confirm(`¿Desactivar la cuenta de ${u.nombre}?`)) accion(api.patch(`/admin/usuarios/${u.id_usuario}/estado`, { activo: !u.activo })); }}>{u.activo ? 'Desactivar' : 'Activar'}</button></td>
              </tr>);
          })}</tbody></table></div>
      ))}
    </div>
  );
}
