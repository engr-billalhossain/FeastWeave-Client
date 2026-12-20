export function Kicker({ children, inverse = false }: { children: string; inverse?: boolean }) {
  return (
    <p
      className={
        "flex items-center gap-3 eyebrow text-[11px] tracking-[0.2em] sm:text-xs " +
        (inverse ? "text-champagne" : "text-gold")
      }
    >
      {children}
    </p>
  );
}
