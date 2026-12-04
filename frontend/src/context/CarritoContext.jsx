import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/cliente.js';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);
const VACIO = { items: [], total: 0, unidades: 0, avisos: [] };

/** El carrito vive en la base de datos: al volver a iniciar sesión se recupera tal como se dejó (RF-08) */
export function CarritoProvider({ children }) {
  const { usuario, esCliente } = useAuth();
  const [carrito, setCarrito] = useState(VACIO);
  const [cargando, setCargando] = useState(false);

  const refrescar = useCallback(async () => {
    if (!esCliente) { setCarrito(VACIO); return VACIO; }
    setCargando(true);
    try { const c = await api.get('/carrito'); setCarrito(c); return c; }
    catch { return VACIO; }
    finally { setCargando(false); }
  }, [esCliente]);

  useEffect(() => { refrescar(); }, [usuario?.id, refrescar]);

  const agregar = async (id_producto, cantidad = 1) => { const r = await api.post('/carrito', { id_producto, cantidad }); setCarrito(r); return r; };
  const modificar = async (id, cantidad) => { const r = await api.put(`/carrito/${id}`, { cantidad }); setCarrito(r); return r; };
  const quitar = async (id) => { const r = await api.delete(`/carrito/${id}`); setCarrito(r); return r; };

  return <Ctx.Provider value={{ carrito, cargando, refrescar, agregar, modificar, quitar }}>{children}</Ctx.Provider>;
}
export const useCarrito = () => useContext(Ctx);
