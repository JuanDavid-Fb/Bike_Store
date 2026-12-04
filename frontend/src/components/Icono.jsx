const RUTAS = {
  llave: 'M14.7 6.3a4 4 0 00-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 005.1-5.4l-2.5 2.5-2.3-.5-.5-2.3 2.3-2.7z',
  correo: 'M3 6h18v12H3zM3 7l9 7 9-7',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  chat: 'M4 5h16v11H9l-5 4V5z',
  calendario: 'M4 6h16v14H4zM4 10h16M8 3v4m8-4v4',
  estrella: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z',
  bolsa: 'M6 7h12l1 13H5L6 7zm3 0a3 3 0 016 0',
  usuario: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0',
  buscar: 'M11 18a7 7 0 100-14 7 7 0 000 14zm9 3l-4.5-4.5',
  sol: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4',
  luna: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  camion: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z',
  audifonos: 'M4 14v-2a8 8 0 0116 0v2M4 14h3v5H4zm13 0h3v5h-3z',
  escudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zm-3 9l2 2 4-4',
  mas: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  editar: 'M4 20h4L19 9l-4-4L4 16v4zm9-13l4 4',
  basura: 'M5 7h14M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z',
  check: 'M5 13l4 4L19 7',
  x: 'M6 6l12 12M18 6L6 18',
  flecha: 'M5 12h14m-6-6l6 6-6 6',
  atras: 'M19 12H5m6-6l-6 6 6 6',
  abajo: 'M6 9l6 6 6-6',
  descarga: 'M12 4v11m-5-5l5 5 5-5M5 20h14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  alerta: 'M12 4l9 16H3L12 4zm0 6v4m0 3v.01',
  caja: 'M3 8l9-5 9 5v8l-9 5-9-5V8zm0 0l9 5 9-5M12 13v8',
  grafico: 'M4 20V10m6 10V4m6 16v-7m5 7H3',
  usuarios: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zm-6 9a6 6 0 0112 0M17 11a3 3 0 100-6m1 9a6 6 0 013 6',
  salir: 'M10 5H5v14h5m4-4l4-3-4-3m4 3H9',
  tarjeta: 'M3 6h18v12H3zM3 10h18M6 15h4',
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9z',
  ayuda: 'M12 21a9 9 0 100-18 9 9 0 000 18zm0-5v.01M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2',
  imprimir: 'M7 8V4h10v4M7 17H4v-7h16v7h-3M7 14h10v6H7z',
  bici: 'M6 18a3.5 3.5 0 100-7 3.5 3.5 0 000 7zm12 0a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM6 14.5l4-8h5l3 8M10 6.5l3 8H6M9 4h3',
};

export default function Icono({ nombre, tam = 20, ...resto }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...resto}>
      <path d={RUTAS[nombre] || RUTAS.ayuda} />
    </svg>
  );
}
