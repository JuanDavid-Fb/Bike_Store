const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const dinero = (n) => cop.format(Number(n) || 0);
export const entero = (n) => new Intl.NumberFormat('es-CO').format(Number(n) || 0);
export const fecha = (d) => new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
export const fechaCorta = (d) => new Date(d).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
export const RE_CORREO = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
