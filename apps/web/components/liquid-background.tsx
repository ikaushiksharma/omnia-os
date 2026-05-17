export function LiquidBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Base gradient layer */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: `linear-gradient(135deg, var(--gradient-from), var(--gradient-via), var(--gradient-to))`,
        }}
      />

      {/* Dark mode darkness overlay */}
      <div className="absolute inset-0 bg-black/0 dark:bg-black/40 transition-colors duration-700" />

      {/* Animated floating blobs for refractive depth */}
      <div
        className="absolute top-1/4 left-1/4 w-[50vw] h-[50vw] rounded-full mix-blend-screen filter blur-[180px] animate-blob opacity-40 dark:opacity-50"
        style={{ backgroundColor: "var(--primary)" }}
      />
      <div
        className="absolute top-1/3 right-1/4 w-[40vw] h-[40vw] rounded-full mix-blend-screen filter blur-[150px] animate-blob animation-delay-2000 opacity-30 dark:opacity-40"
        style={{ backgroundColor: "var(--secondary)" }}
      />
      <div
        className="absolute bottom-1/4 left-1/3 w-[35vw] h-[35vw] rounded-full mix-blend-screen filter blur-[120px] animate-blob animation-delay-4000 opacity-40 dark:opacity-50"
        style={{ backgroundColor: "var(--primary)" }}
      />

      {/* Subtle noise texture overlay for depth */}
      <div
        className="absolute inset-0 opacity-[0.015] dark:opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Vignette effect for depth */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.1)_100%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.3),rgba(0,0,0,0.6)_100%)]" />
    </div>
  );
}
