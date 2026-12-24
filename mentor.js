// Chat for the Ask AI tab. Uses the Worker when configured, built-in answers otherwise.
const Mentor = (() => {
  const $ = id => document.getElementById(id);
  const HELLO = "Hi! Ask me about valuation, dilution, due diligence or your current portfolio.";
  let history = [], busy = false, getGame = () => ({}), run = 0;
  const url = () => (window.VENTURELAB_AI_URL || "").trim();

  function builtIn(q) {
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
    const pending = bubble("Thinking…", "assistant");
    let answer;
    if (url()) {
      try {
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
        const res = await fetch(url(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-8), game: getGame() }), signal: stop.signal });
        clearTimeout(timer);
        const data = await res.json();
        if (!res.ok || !data.reply) throw new Error();
        answer = data.reply;
      } catch {
        answer = "I couldn't reach the AI just now, so here is the built-in answer.\n\n" + builtIn(q);
      }
    } else answer = builtIn(q);
    busy = false; $("sendBtn").disabled = false;
    if (mine !== run) return; // chat was cleared while waiting
    pending.textContent = answer;
    history.push({ role: "assistant", content: answer });
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
  }

  function clear() { run++; history = []; $("chatMessages").textContent = ""; bubble(HELLO, "assistant"); }

  function init(gameSnapshot) {
    getGame = gameSnapshot;
    $("chatMode").textContent = url() ? "AI mode" : "Built-in answers · AI not set up yet";
    $("mentorForm").addEventListener("submit", e => { e.preventDefault(); ask($("mentorInput").value); });
    $("clearChat").addEventListener("click", clear);
    clear();
  }
  return { init, ask, clear };
})();
