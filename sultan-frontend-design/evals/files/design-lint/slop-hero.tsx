export function Hero() {
  return (
    <section className="h-screen bg-gradient-to-r from-purple-600 to-pink-500">
      <p className="uppercase tracking-widest text-xs text-white/70">Introducing</p>
      <h1 className="bg-clip-text text-transparent">Unleash your workflow ✨</h1>
      <p>Lorem ipsum dolor sit amet. Trusted by 10,000+ teams and 10x faster.</p>
      <div className="rounded-xl border-l-4 border-indigo-500 p-6" onClick={() => go()}>Card</div>
      <img src="https://picsum.photos/800" />
      <button className="transition-all hover:-translate-y-1">Learn more</button>
    </section>
  );
}
