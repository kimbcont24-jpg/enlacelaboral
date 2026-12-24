/** Claude, el robot que ayuda al equipo del blog: dibujo propio, con lentes, lápiz y libreta. Solo SVG, sin animación. */
export function RobotClaude({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 120" role="img" aria-label="Dibujo de Claude, el robot del equipo, con lentes, una libreta y un lápiz" className={className}>
      <path d="M54 20V9" stroke="#1b0b33" strokeWidth="4" strokeLinecap="round" />
      <circle cx="54" cy="8" r="6" fill="#e4f35b" stroke="#1b0b33" strokeWidth="3" />
      {/* cuerpo y brazos */}
      <path d="M26 88c-10 2-14 10-13 20" fill="none" stroke="#8a35e0" strokeWidth="9" strokeLinecap="round" />
      <rect x="25" y="74" width="58" height="42" rx="16" fill="#8a35e0" />
      {/* cabeza */}
      <rect x="5" y="38" width="12" height="20" rx="6" fill="#1b0b33" />
      <rect x="91" y="38" width="12" height="20" rx="6" fill="#1b0b33" />
      <rect x="12" y="18" width="84" height="60" rx="24" fill="#cc9cff" />
      <rect x="21" y="27" width="66" height="42" rx="17" fill="#1b0b33" />
      {/* lentes, ojos y sonrisa */}
      <g fill="none" stroke="#e4f35b" strokeWidth="3"><circle cx="40" cy="45" r="11" /><circle cx="68" cy="45" r="11" /><path d="M51 44q3-3 6 0" /></g>
      <circle cx="41" cy="46" r="4.5" fill="#fff" /><circle cx="69" cy="46" r="4.5" fill="#fff" />
      <path d="M48 61q6 5 12 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {/* libreta */}
      <g transform="rotate(-6 52 100)">
        <rect x="32" y="84" width="42" height="32" rx="5" fill="#fff" stroke="#1b0b33" strokeWidth="3" />
        <path d="M40 94h26M40 101h26M40 108h14" stroke="#cc9cff" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* brazo que levanta el lápiz */}
      <path d="M80 92c14 2 24-4 27-16" fill="none" stroke="#8a35e0" strokeWidth="9" strokeLinecap="round" />
      <g transform="rotate(24 112 62)">
        <rect x="107" y="38" width="11" height="36" fill="#e4f35b" stroke="#1b0b33" strokeWidth="3" />
        <path d="M107 38l5.5-13 5.5 13z" fill="#fff" stroke="#1b0b33" strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
