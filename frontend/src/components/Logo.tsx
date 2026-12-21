export default function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 3l11 6.5v13L16 29 5 22.5v-13z" stroke="#4FD1E8" strokeWidth="2.2" />
      <path d="M11 21V11l10 10V11" stroke="#4FD1E8" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}
