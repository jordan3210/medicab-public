/** Logo MediCab : étoile géométrique marocaine (Khatam) épurée en laiton & émeraude avec croix médicale */
export default function Logo({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} className={className} role="img" aria-label="MediCab — Dr Ghizlane Bahbah">
      <defs>
        <linearGradient id="medicab-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#176d62" />
          <stop offset="100%" stopColor="#0f3f3a" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="124" fill="url(#medicab-bg)" />
      {/* Khatam marocain (étoile octogonale fine en laiton doré) */}
      <g fill="none" stroke="#d9b166" strokeWidth="14" strokeLinejoin="round" opacity="0.92">
        <rect x="132" y="132" width="248" height="248" rx="18" />
        <rect x="132" y="132" width="248" height="248" rx="18" transform="rotate(45 256 256)" />
      </g>
      {/* Médaillon central épuré */}
      <circle cx="256" cy="256" r="102" fill="#0f3f3a" stroke="#d9b166" strokeWidth="8" strokeOpacity="0.65" />
      {/* Croix médicale minimaliste */}
      <path d="M256 196v120M196 256h120" stroke="#faf7f2" strokeWidth="28" strokeLinecap="round" />
    </svg>
  );
}
