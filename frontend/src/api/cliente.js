// Cliente HTTP: agrega el token JWT y convierte los errores de la API en ErrorApi
const BASE = import.meta.env.VITE_API_URL || '';
const CLAVE_TOKEN = 'bikestore_token';

export class ErrorApi extends Error {
  constructor(estado, mensaje, errores) {
    super(mensaje);
    this.estado = estado;
    this.errores = errores || {};
  }
}

export const token = {
  leer: () => { try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; } },
  guardar: (t) => { try { localStorage.setItem(CLAVE_TOKEN, t); } catch { /* sin almacenamiento */ } },
  borrar: () => { try { localStorage.removeItem(CLAVE_TOKEN); } catch { /* sin almacenamiento */ } },
};

let alExpirar = () => {};
export const configurarExpiracion = (fn) => { alExpirar = fn; };
export const urlImagen = (ruta) => (!ruta ? '' : /^https?:/.test(ruta) ? ruta : BASE + ruta);

async function pedir(metodo, ruta, cuerpo, { blob = false } = {}) {
  const cab = {};
  const t = token.leer();
  if (t) cab.Authorization = `Bearer ${t}`;
  let body;
  if (cuerpo instanceof FormData) body = cuerpo;
  else if (cuerpo !== undefined) { cab['Content-Type'] = 'application/json'; body = JSON.stringify(cuerpo); }
  let res;
  try { res = await fetch(`${BASE}/api${ruta}`, { method: metodo, headers: cab, body }); }
  catch { throw new ErrorApi(0, 'No fue posible conectar con el servidor. Inténtelo de nuevo.'); }
  if (!res.ok) {
    let datos = {};
    try { datos = await res.json(); } catch { /* sin cuerpo */ }
    if (res.status === 401 && t && !ruta.startsWith('/auth/login')) alExpirar();
    throw new ErrorApi(res.status, datos.mensaje || 'Ocurrió un error inesperado.', datos.errores);
  }
  if (blob) {
    const nombre = /filename="?([^"]+)"?/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'informe';
    return { blob: await res.blob(), nombre };
  }
  return res.status === 204 ? null : res.json();
}

const consulta = (obj = {}) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined) p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  get: (ruta, params) => pedir('GET', ruta + consulta(params)),
  post: (ruta, cuerpo) => pedir('POST', ruta, cuerpo ?? {}),
  put: (ruta, cuerpo) => pedir('PUT', ruta, cuerpo ?? {}),
  patch: (ruta, cuerpo) => pedir('PATCH', ruta, cuerpo ?? {}),
  delete: (ruta) => pedir('DELETE', ruta),
  descargar: (ruta, params) => pedir('GET', ruta + consulta(params), undefined, { blob: true }),
};
