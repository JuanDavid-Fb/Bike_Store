import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icono from '../components/Icono.jsx';
import TarjetaProducto from '../components/TarjetaProducto.jsx';
import { Cargando, Vacio, Alerta } from '../components/Comunes.jsx';
import { api } from '../api/cliente.js';

/** HU-01 y HU-02: catálogo público con filtro por categoría, orden por precio y paginación */
export default function Tienda({ tipo = 'bicicleta' }) {
  const esBici = tipo === 'bicicleta';
  const ruta = esBici ? '/tienda' : '/accesorios';
  const [params, setParams] = useSearchParams();
  const categoria = params.get('categoria') || '';
  const orden = params.get('orden') || '';
  const q = params.get('q') || '';
  const pagina = Number(params.get('pagina')) || 1;
  const [categorias, setCategorias] = useState([]);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [texto, setTexto] = useState(q);

  useEffect(() => { setTexto(''); api.get('/categorias').then((c) => setCategorias(c.filter((x) => x.tipo === tipo))).catch(() => {}); }, [tipo]);
  useEffect(() => {
    let vigente = true;
    setDatos(null); setError('');
    api.get('/productos', { tipo, categoria, orden, q, pagina, limite: 12 })
      .then((r) => vigente && setDatos(r))
      .catch((e) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [tipo, categoria, orden, q, pagina]);

  const cambiar = (cambios) => {
    const n = new URLSearchParams(params);
    Object.entries({ pagina: '', ...cambios }).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    setParams(n);
  };
  const nombreCat = categorias.find((c) => String(c.id_categoria) === categoria)?.nombre;
  const hayFiltros = categoria || orden || q;

  return (
    <div className="contenedor pagina">
      <header className="pagina-cab">
        <div><span className="etiqueta etiqueta-osca">{esBici ? 'Tienda' : 'Accesorios'}</span><h1>{esBici ? (nombreCat ? `Bicicletas ${nombreCat.toLowerCase()}` : 'Bicicletas para cada terreno') : (nombreCat || 'Accesorios para rodar seguro')}</h1>
          <p className="sub">{esBici ? 'Todos los precios incluyen IVA, armado y primer ajuste en taller. Entra a cada ficha para ver componentes, materiales y terreno de uso.' : 'Cascos, protección, luces, candados y herramientas. Explora sin crear cuenta; para comprar, inicia sesión.'}</p></div>
      </header>

      <div className="filtros">
        <div className="chips" role="group" aria-label="Filtrar por categoría">
          <button type="button" className={`chip-btn${!categoria ? ' activo' : ''}`} onClick={() => cambiar({ categoria: '' })}>Todas</button>
          {categorias.map((c) => (
            <button key={c.id_categoria} type="button" className={`chip-btn${categoria === String(c.id_categoria) ? ' activo' : ''}`} onClick={() => cambiar({ categoria: c.id_categoria })}>{c.nombre}</button>
          ))}
        </div>
        <div className="filtros-der">
          <form className="buscador" onSubmit={(e) => { e.preventDefault(); cambiar({ q: texto.trim() }); }} role="search">
            <Icono nombre="buscar" tam={18} />
            <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={esBici ? 'Buscar modelo o componente' : 'Buscar accesorio'} aria-label="Buscar" />
          </form>
          <select value={orden} onChange={(e) => cambiar({ orden: e.target.value })} aria-label="Ordenar por precio">
            <option value="">Ordenar: sugeridos</option>
            <option value="asc">Precio: menor a mayor</option>
            <option value="desc">Precio: mayor a menor</option>
          </select>
        </div>
      </div>

      <Alerta>{error}</Alerta>
      {!datos && !error && <Cargando texto="Cargando…" />}
      {datos && (
        <>
          <p className="conteo">{datos.total} {esBici ? (datos.total === 1 ? 'bicicleta' : 'bicicletas') : (datos.total === 1 ? 'accesorio' : 'accesorios')}{hayFiltros && <button type="button" className="enlace" onClick={() => { setTexto(''); setParams({}); }}>Limpiar filtros</button>}</p>
          {datos.productos.length === 0 ? (
            <Vacio icono="bici" titulo={categoria ? 'No hay productos disponibles en esta categoría.' : q ? 'No encontramos resultados para tu búsqueda.' : 'No hay productos disponibles en este momento.'}
              texto={hayFiltros ? 'Prueba con otra categoría o quita los filtros.' : 'Vuelve pronto: estamos renovando el catálogo.'}
              accion={hayFiltros && <button type="button" className="btn btn-primario" onClick={() => { setTexto(''); setParams({}); }}>Ver todo</button>} />
          ) : (
            <div className="rejilla">{datos.productos.map((p) => <TarjetaProducto key={p.id_producto} p={p} />)}</div>
          )}
          {datos.paginas > 1 && (
            <nav className="paginacion" aria-label="Paginación">
              <button type="button" className="btn btn-contorno btn-peq" disabled={pagina <= 1} onClick={() => cambiar({ pagina: pagina - 1 })}><Icono nombre="atras" tam={16} /> Anterior</button>
              <span>Página {datos.pagina} de {datos.paginas}</span>
              <button type="button" className="btn btn-contorno btn-peq" disabled={pagina >= datos.paginas} onClick={() => cambiar({ pagina: pagina + 1 })}>Siguiente <Icono nombre="flecha" tam={16} /></button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
