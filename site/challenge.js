// Class challenge: everyone who opens a market with the same code gets the same prices and headlines.
const Challenge = (() => {
  const raw = new URLSearchParams(location.search).get("class") || "";
  const code = /^[A-Z0-9]{4,10}$/i.test(raw) ? raw.toUpperCase() : "";
  // A small seeded random number generator.
  function seeded(text) {
    let a = 2166136261;
    for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // Runs one piece of the game with the class's random numbers, then puts the normal ones back.
  function fixed(seed, work) {
    const normal = Math.random;
    Math.random = seeded(seed);
    try { return work(); } finally { Math.random = normal; }
  }
  const run = (part, work) => code ? fixed(`${code}:${part}`, work) : work();
  return { code, run, fixed, seeded, END: 13 };
})();
