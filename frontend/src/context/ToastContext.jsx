import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Icono from '../components/Icono.jsx';

const Ctx = createContext(null);

export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const id = useRef(0);
  const quitar = useCallback((n) => setAvisos((a) => a.filter((x) => x.id !== n)), []);
  const avisar = useCallback((texto, tipo = 'ok') => {
    const n = ++id.current;
    setAvisos((a) => [...a.slice(-3), { id: n, texto, tipo }]);
    setTimeout(() => quitar(n), tipo === 'error' ? 6000 : 3800);
  }, [quitar]);
  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`toast toast-${a.tipo}`}>
            <Icono nombre={a.tipo === 'error' ? 'alerta' : 'check'} tam={18} />
            <span>{a.texto}</span>
            <button type="button" className="toast-x" onClick={() => quitar(a.id)} aria-label="Cerrar aviso"><Icono nombre="x" tam={14} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
