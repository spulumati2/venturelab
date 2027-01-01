// Chat for the Ask AI tab. Uses the Worker when configured, built-in answers otherwise.
const Mentor = (() => {
  const $ = id => document.getElementById(id);
  const HELLO = "Hi! Let me know what I can help you with.";
  let history = [], busy = false, getGame = () => ({}), run = 0;
  const url = () => (window.VENTURELAB_AI_URL || "").trim();

  let builtIn = function (q) {
    const t = q.toLowerCase(), g = getGame();
    if (t.includes("portfolio")) {
      const list = g.investments || [], live = list.filter(x => !x.shutDown);
      if (!live.length) return "You have no active investments right now. Open the marketplace, pick a company and ask yourself what you would need to verify first.";
      const sectors = new Set(live.map(x => x.sector)).size;
      return `You have ${live.length} active investment(s) across ${sectors} sector(s), ${list.length - live.length} shut down, and $${g.cash.toLocaleString("en-US")} in cash. ` +
        (live.length < 4 ? "That is concentrated: one failure would hurt a lot." : "You have spread your bets. Keep some cash for later.");
    }
    if (/dilut/.test(t)) return "Dilution happens when a company issues new shares. Your percentage usually falls, although your stake can still be worth more if the company's value rose.";
    if (/diligence|look for|research/.test(t)) return "Check customer demand, market size, competitors, the product, retention, revenue assumptions, costs, legal issues and the founders.";
    if (/pre-money|post-money|valuation/.test(t)) return "Pre-money is the value before the investment. Post-money = pre-money + investment. $1M invested at $4M pre-money gives $5M post-money and 20% ownership.";
    if (/ownership|equity/.test(t)) return "Simplified: ownership = investment ÷ post-money valuation. $500,000 into a $4.5M post-money company is about 11.1%.";
    if (/exit|sell|return|moic/.test(t)) return "An exit is when you get money back, for example through an acquisition or IPO. Until then a gain is only on paper.";
    return "The built-in helper only knows a few topics: valuation, ownership, dilution, due diligence, exits and your portfolio.";
  };

  // Models sometimes add markdown. Show it as plain text.
  const tidy = t => t.replace(/\*\*(.*?)\*\*/g, "$1").replace(/^#+\s*/gm, "").replace(/^\s*[*-]\s+/gm, "• ").trim();
  let START = ["How does dilution work?", "What should I check before investing?", "Review my portfolio"];
  const FOLLOW = ["Give me an example", "Explain that more simply", "How does that apply to my portfolio?"];

  function chips(list) {
    $("chips").replaceChildren(...list.map(text => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = text;
      b.addEventListener("click", () => ask(text));
      return b;
    }));
  }

  function bubble(text, who) {
    const d = document.createElement("div");
    d.className = "bubble " + who;
    d.textContent = text; // textContent, so replies can never inject HTML
    $("chatMessages").appendChild(d);
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
    return d;
  }

  async function ask(question) {
    const q = String(question).trim().slice(0, 600);
    if (!q || busy) return;
    busy = true; $("sendBtn").disabled = true; $("mentorInput").value = "";
    const mine = run;
    bubble(q, "user");
    history.push({ role: "user", content: q });
    // Keep the conversation bounded: an hour of questions would otherwise grow without limit and
    // every request would carry the whole transcript. The Worker also trims, but the browser should
    // never send more than it needs.
    if (history.length > 40) history = history.slice(-40);
    chips([]);
    const pending = bubble("", "assistant typing");
    pending.innerHTML = "<i></i><i></i><i></i>";
    pending.setAttribute("aria-label", "Writing an answer");
    let answer;
    if (url()) {
      try {
        const human = await window.botCheck?.($("mentorForm").parentElement);
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
        const res = await fetch(url(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ human, messages: history.slice(-8), game: { ...getGame(), replyLanguage: document.documentElement.lang === "es" ? "Spanish" : "English" } }), signal: stop.signal });
        clearTimeout(timer);
        const data = await res.json();
        if (!res.ok || !data.reply) throw new Error();
        answer = data.reply;
      } catch {
        answer = "I couldn't reach the AI just now, so here is the built-in answer.\n\n" + builtIn(q);
      }
    } else answer = builtIn(q);
    if (mine !== run) return; // chat was cleared while waiting
    busy = false; $("sendBtn").disabled = false;
        pending.className = "bubble assistant";
    pending.removeAttribute("aria-label");
    pending.textContent = tidy(answer);
    chips(FOLLOW);
    history.push({ role: "assistant", content: answer });
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
  }

  function clear() { run++; history = []; busy = false; $("sendBtn").disabled = false; $("chatMessages").textContent = ""; bubble(HELLO, "assistant"); chips(START); }

  function init(gameSnapshot, options = {}) {
    if (options.builtIn) builtIn = options.builtIn;
    if (options.start) START = options.start;
    getGame = gameSnapshot;
    $("chatMode").textContent = url() ? options.subject || "About venture capital and your game" : "Built-in answers only";
    $("mentorForm").addEventListener("submit", e => { e.preventDefault(); ask($("mentorInput").value); });
    $("clearChat").addEventListener("click", clear);
    clear();
  }
  return { init, ask, clear };
})();
