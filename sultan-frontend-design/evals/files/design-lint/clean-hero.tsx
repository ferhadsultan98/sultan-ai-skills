export function Hero() {
  return (
    <section className="min-h-svh bg-[var(--surface)] px-6 py-24">
      <h1 className="text-balance font-display text-5xl">Book a cellar tasting in Tbilisi</h1>
      <p className="max-w-prose text-pretty">Twelve natural wines, poured by the people who made them.</p>
      <img src="/img/cellar.avif" alt="Qvevri cellar with clay vessels" width="1600" height="1000" />
      <button className="transition-colors duration-150 active:scale-[0.97]">Book a tasting</button>
    </section>
  );
}
