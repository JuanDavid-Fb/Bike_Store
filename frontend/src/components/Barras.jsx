/** Barras de aptitud por terreno (0 a 10): verde si responde muy bien, ámbar si es regular */
export default function Barras({ aptitud, claves }) {
  if (!aptitud) return null;
  const lista = (claves || Object.keys(aptitud)).filter((k) => aptitud[k] != null);
  return (
    <ul className="aptitud" aria-label="Aptitud por terreno">
      {lista.map((k) => (
        <li key={k}>
          <span>{k}</span>
          <i className="puntos" aria-hidden="true">{Array.from({ length: 10 }, (_, n) => <b key={n} className={n < aptitud[k] ? (aptitud[k] >= 8 ? 'on alto' : 'on') : ''} />)}</i>
          <em>{aptitud[k]}/10</em>
        </li>
      ))}
    </ul>
  );
}
