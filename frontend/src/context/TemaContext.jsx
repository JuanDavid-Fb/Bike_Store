import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);

export function TemaProvider({ children }) {
  const [tema, setTema] = useState(() => document.documentElement.dataset.tema || 'claro');
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    try { localStorage.setItem('bikestore_tema', tema); } catch { /* sin almacenamiento */ }
  }, [tema]);
  return <Ctx.Provider value={{ tema, alternar: () => setTema((t) => (t === 'oscuro' ? 'claro' : 'oscuro')) }}>{children}</Ctx.Provider>;
}
export const useTema = () => useContext(Ctx);
