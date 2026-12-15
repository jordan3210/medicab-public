/** Logo MediCab : stéthoscope blanc sur bleu Majorelle, embouts safran */
export default function Logo({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} className={className} role="img" aria-label="MediCab">
      <rect width="512" height="512" rx="128" fill="#4a3fd1" />
      <path d="M176 128v104a80 80 0 0 0 160 0V128" fill="none" stroke="#fff" strokeWidth="36" strokeLinecap="round" />
      <path d="M256 312v24a72 72 0 0 0 144 0v-40" fill="none" stroke="#fff" strokeWidth="36" strokeLinecap="round" />
      <circle cx="400" cy="260" r="36" fill="none" stroke="#fff" strokeWidth="28" />
      <path d="M140 128h72M300 128h72" stroke="#f2c14e" strokeWidth="28" strokeLinecap="round" />
    </svg>
  );
}
