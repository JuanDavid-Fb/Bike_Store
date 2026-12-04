export const RE_CORREO = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const texto = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
export const esCorreo = (v) => RE_CORREO.test(String(v || '').trim());
export const claveValida = (v) => typeof v === 'string' && v.length >= 8 && v.length <= 72 && /[A-Za-z]/.test(v) && /\d/.test(v);
export const esEntero = (v) => v !== '' && v !== null && v !== undefined && Number.isInteger(Number(v));
export const esFecha = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v));

/** Valida el número de tarjeta con el algoritmo de Luhn */
export function luhn(numero) {
  const d = String(numero).replace(/\D/g, '');
  if (d.length < 13 || d.length > 19) return false;
  let suma = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    suma += n;
  }
  return suma % 10 === 0;
}
