/**
 * The ambient backdrop. Hidden by CSS unless <html data-ambient="on">, which
 * the pre-paint script sets from the stored theme config, so toggling it never
 * flashes on load.
 */
export function LiquidBackground() {
  return (
    <div
      aria-hidden
      className="ambient-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="absolute inset-0 transition-[background] duration-700"
        style={{
          background: `linear-gradient(135deg, var(--gradient-from), var(--gradient-via), var(--gradient-to))`
        }}
      />
      <div className="absolute inset-0 dark:bg-black/40" />
      <div className="absolute top-1/4 left-1/4 h-[50vw] w-[50vw] animate-blob rounded-full bg-primary opacity-25 mix-blend-screen blur-[180px] dark:opacity-10" />
      <div className="animation-delay-2000 absolute top-1/3 right-1/4 h-[40vw] w-[40vw] animate-blob rounded-full bg-secondary opacity-20 mix-blend-screen blur-[150px] dark:opacity-5" />
    </div>
  )
}
