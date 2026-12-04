import { useEffect, useRef, useState } from 'react';

/** Aparece suavemente al entrar en pantalla */
export function Revelar({ children, retraso = 0, className = '' }) {
  const ref = useRef(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setVisto(true); return; }
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); o.disconnect(); } }, { threshold: 0.12 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return <div ref={ref} className={`revelar${visto ? ' visto' : ''} ${className}`} style={{ transitionDelay: `${retraso}ms` }}>{children}</div>;
}

/** Contador animado */
export function Contador({ hasta, sufijo = '' }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const correr = () => {
      const t0 = performance.now();
      const paso = (t) => { const p = Math.min((t - t0) / 1200, 1); setN(Math.round(hasta * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    };
    if (!el || !('IntersectionObserver' in window)) { setN(hasta); return; }
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { correr(); o.disconnect(); } });
    o.observe(el);
    return () => o.disconnect();
  }, [hasta]);
  return <span ref={ref}>{n}{sufijo}</span>;
}
