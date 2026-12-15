/**
 * Motif zellige (étoile à 8 branches, « khatam ») : la signature visuelle de MediCab.
 * Décoratif uniquement (aria-hidden). À utiliser avec parcimonie : connexion, accueil, bas du menu.
 */
export default function Zellige({ className = "", opacity = 0.12, color = "#ffffff", size = 56 }: { className?: string; opacity?: number; color?: string; size?: number }) {
  const id = `zellige-${size}-${color.replace("#", "")}`;
  const c = size / 2;
  const r = size * 0.36;
  const sq = (rot: number) => {
    const pts = [0, 1, 2, 3].map((i) => {
      const a = ((rot + i * 90) * Math.PI) / 180;
      return `${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`;
    });
    return pts.join(" ");
  };
  return (
    <svg aria-hidden="true" className={`pointer-events-none ${className}`} width="100%" height="100%">
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <g fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={1.25}>
            <polygon points={sq(0)} />
            <polygon points={sq(45)} />
            <circle cx={c} cy={c} r={size * 0.12} />
            <path d={`M0 0 L${size * 0.14} ${size * 0.14} M${size} 0 L${size - size * 0.14} ${size * 0.14} M0 ${size} L${size * 0.14} ${size - size * 0.14} M${size} ${size} L${size - size * 0.14} ${size - size * 0.14}`} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
