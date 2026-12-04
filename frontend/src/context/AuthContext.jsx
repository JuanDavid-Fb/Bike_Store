import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, token, configurarExpiracion } from '../api/cliente.js';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(!!token.leer());
  const [expirada, setExpirada] = useState(false);

  const cerrarSesion = useCallback(() => { token.borrar(); setUsuario(null); }, []);

  useEffect(() => {
    configurarExpiracion(() => { token.borrar(); setUsuario(null); setExpirada(true); });
    if (!token.leer()) return;
    api.get('/auth/yo').then((r) => setUsuario(r.usuario)).catch(() => token.borrar()).finally(() => setCargando(false));
  }, []);

  const iniciarSesion = async (correo, clave) => {
    const r = await api.post('/auth/login', { correo, clave });
    token.guardar(r.token);
    setExpirada(false);
    setUsuario(r.usuario);
    return r.usuario;
  };

  return (
    <Ctx.Provider value={{ usuario, cargando, iniciarSesion, cerrarSesion, expirada, limpiarExpirada: () => setExpirada(false), esAdmin: usuario?.rol === 'administrador', esCliente: usuario?.rol === 'cliente' }}>
      {children}
    </Ctx.Provider>
  );
}
export const useAuth = () => useContext(Ctx);
