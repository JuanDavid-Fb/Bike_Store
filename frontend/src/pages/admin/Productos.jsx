import { useCallback, useEffect, useState } from 'react';
import Icono from '../../components/Icono.jsx';
import { Alerta, Campo, Cargando, Modal, Vacio } from '../../components/Comunes.jsx';
import { api, urlImagen } from '../../api/cliente.js';
import { dinero } from '../../utils/formato.js';
import { useToast } from '../../context/ToastContext.jsx';

const NUEVO = { nombre: '', id_categoria: '', descripcion: '', precio: '', existencias: '' };

function Formulario({ producto, cats, onCerrar, onGuardado }) {
  const [f, setF] = useState(producto ? { nombre: producto.nombre, id_categoria: String(producto.id_categoria), descripcion: producto.descripcion, precio: String(producto.precio), existencias: String(producto.existencias) } : NUEVO);
  const [archivo, setArchivo] = useState(null);
  const [vista, setVista] = useState(producto ? urlImagen(producto.imagen) : '');
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const elegir = (e) => {
    const a = e.target.files[0]; if (!a) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(a.type)) { setErrores((s) => ({ ...s, imagen: 'La imagen debe ser JPG, PNG o WEBP.' })); return; }
    if (a.size > 5 * 1024 * 1024) { setErrores((s) => ({ ...s, imagen: 'La imagen no puede superar 5 MB.' })); return; }
    setErrores((s) => ({ ...s, imagen: undefined })); setArchivo(a); setVista(URL.createObjectURL(a));
  };

  const enviar = async (ev) => {
    ev.preventDefault(); setError(''); setErrores({});
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, v));
    if (archivo) fd.append('imagen', archivo);
    setEnviando(true);
    try {
      const r = producto ? await api.put(`/admin/productos/${producto.id_producto}`, fd) : await api.post('/admin/productos', fd);
      onGuardado(r.mensaje);
    } catch (e) { setError(e.message); setErrores(e.errores || {}); } finally { setEnviando(false); }
  };

  return (
    <Modal titulo={producto ? 'Editar producto' : 'Nuevo producto'} onCerrar={onCerrar} ancho={640}>
      <form onSubmit={enviar} noValidate className="form-vertical">
        <Campo etiqueta="Nombre" id="p-nombre" error={errores.nombre}><input id="p-nombre" value={f.nombre} onChange={set('nombre')} /></Campo>
        <div className="grid-campos">
          <Campo etiqueta="Categoría" id="p-cat" error={errores.id_categoria}><select id="p-cat" value={f.id_categoria} onChange={set('id_categoria')}><option value="">Selecciona</option>{cats.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Precio (COP)" id="p-precio" error={errores.precio}><input id="p-precio" inputMode="numeric" value={f.precio} onChange={set('precio')} /></Campo>
          <Campo etiqueta="Existencias" id="p-ex" error={errores.existencias}><input id="p-ex" inputMode="numeric" value={f.existencias} onChange={set('existencias')} /></Campo>
          <Campo etiqueta="Imagen (JPG, PNG o WEBP, máx. 5 MB)" id="p-img" error={errores.imagen}><input id="p-img" type="file" accept="image/jpeg,image/png,image/webp" onChange={elegir} /></Campo>
        </div>
        {vista && <img className="vista-previa" src={vista} alt="Vista previa" />}
        <Campo etiqueta="Descripción" id="p-desc" error={errores.descripcion}><textarea id="p-desc" rows={4} value={f.descripcion} onChange={set('descripcion')} /></Campo>
        <Alerta>{error}</Alerta>
        <div className="fila-botones fin"><button type="button" className="btn btn-fantasma" onClick={onCerrar}>Cancelar</button><button className="btn btn-primario" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button></div>
      </form>
    </Modal>
  );
}

export default function Productos() {
  const avisar = useToast();
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [estado, setEstado] = useState('');
  const [lista, setLista] = useState(null); const [cats, setCats] = useState([]); const [error, setError] = useState('');
  const [edit, setEdit] = useState(undefined);

  useEffect(() => { api.get('/categorias').then(setCats).catch(() => {}); }, []);
  const cargar = useCallback(() => {
    api.get('/admin/productos', { q, categoria: cat, estado, limite: 100 }).then((r) => { setLista(r.productos); setError(''); }).catch((e) => setError(e.message));
  }, [q, cat, estado]);
  useEffect(() => { const t = setTimeout(cargar, 250); return () => clearTimeout(t); }, [cargar]);

  const alternar = async (p) => {
    if (p.activo && !window.confirm(`¿Inactivar "${p.nombre}"? Dejará de verse en el catálogo, pero se conservan sus pedidos.`)) return;
    try { const r = await api.patch(`/admin/productos/${p.id_producto}/estado`, { activo: !p.activo }); avisar(r.mensaje); cargar(); }
    catch (e) { avisar(e.message, 'error'); }
  };

  return (
    <div>
      <header className="pagina-cab"><div><h1>Productos</h1><p className="sub">Registra, edita e inactiva productos del catálogo.</p></div>
        <button className="btn btn-primario" onClick={() => setEdit(null)}><Icono nombre="mas" tam={18} /> Nuevo producto</button></header>
      <div className="filtros panel">
        <label className="buscador"><Icono nombre="buscar" tam={18} /><input placeholder="Buscar por nombre…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" /></label>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoría"><option value="">Todas las categorías</option>{cats.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>)}</select>
        <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado"><option value="">Todos los estados</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select>
      </div>
      <Alerta>{error}</Alerta>
      {!lista && !error ? <Cargando /> : lista && (lista.length === 0 ? <Vacio icono="bici" titulo="No se encontraron productos." /> : (
        <div className="panel tabla-scroll"><table className="tabla">
          <thead><tr><th>Producto</th><th>Categoría</th><th className="num">Precio</th><th className="num">Stock</th><th>Estado</th><th /></tr></thead>
          <tbody>{lista.map((p) => (
            <tr key={p.id_producto} className={p.activo ? '' : 'inactivo'}>
              <td><div className="celda-prod"><img src={urlImagen(p.imagen)} alt="" /><b>{p.nombre}</b></div></td>
              <td>{p.categoria}</td><td className="num">{dinero(p.precio)}</td><td className="num">{p.existencias}</td>
              <td><span className={`chip ${p.activo ? 'chip-ok' : 'chip-suave'}`}>{p.activo ? 'Activo' : 'Inactivo'}</span></td>
              <td className="acc"><button className="btn btn-peq btn-contorno" onClick={() => setEdit(p)}><Icono nombre="editar" tam={16} /> Editar</button>
                <button className={`btn btn-peq ${p.activo ? 'btn-fantasma peligro' : 'btn-contorno'}`} onClick={() => alternar(p)}>{p.activo ? 'Inactivar' : 'Activar'}</button></td>
            </tr>))}</tbody></table></div>
      ))}
      {edit !== undefined && <Formulario producto={edit} cats={cats} onCerrar={() => setEdit(undefined)} onGuardado={(m) => { setEdit(undefined); avisar(m); cargar(); }} />}
    </div>
  );
}
