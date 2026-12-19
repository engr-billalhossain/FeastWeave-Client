export function Kicker({ children, inverse = false }: { children: string; inverse?: boolean }) {
  return (
    <p
      className={
        "flex items-center gap-3 eyebrow text-[11px] tracking-[0.2em] sm:text-xs " +
        (inverse ? "text-champagne" : "text-gold")
      }
    >
      <svg aria-hidden="true" width="44" height="10" viewBox="0 0 44 10" fill="currentColor">
        <path d="M0 4.5h36v1H0zM35 5l4-4 4 4-4 4z" />
      </svg>
      {children}
    </p>
  );
}
