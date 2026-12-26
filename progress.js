// Reads the saves on this device and shows missions, quizzes and a printable certificate.
(() => {
  const $ = id => document.getElementById(id);
  const read = key => { try { return JSON.parse(localStorage.getItem("venturelab-" + key)); } catch { return null; } };
  const money = n => "$" + Math.round(n).toLocaleString("en-US");
  // id, title, page, quizzes available, saved game
  const GAMES = [["vc", "Venture capital", "vc.html", lessons.length, "save"], ["stocks", "Stock market", "market.html?m=stocks", 7], ["bonds", "Bonds", "market.html?m=bonds", 6], ["crypto", "Crypto", "market.html?m=crypto", 6],
    ["fx", "Currencies and commodities", "market.html?m=fx", 6], ["property", "Real estate", "market.html?m=property", 6], ["derivatives", "Options and futures", "market.html?m=derivatives", 6]];
  let doneAll = 0, quizAll = 0, markets = 0;

  $("cards").innerHTML = GAMES.map(([id, title, page, quizzes, key = id]) => {
    const d = read(key), done = Array.isArray(d?.done) ? d.done : [], missions = Coach.MISSIONS[id];
    const passed = Math.min(quizzes, (d?.passed || d?.completed || []).length), finished = missions.filter(m => done.includes(m[0])).length;
    const worth = !d ? null : id === "vc" ? (+d.cash || 0) + (d.investments || []).reduce((a, x) => a + (+x.value || 0), 0) : d.total;
    doneAll += finished; quizAll += passed; if (finished || passed) markets++;
    return `<article class="panel"><h2><a href="${page}">${title}</a></h2>
      <p class="soft">${Number.isFinite(worth) ? `Account: ${money(worth)}` : "Not started yet"}</p>
      <p>${finished} of ${missions.length} missions</p><div class="bar"><i style="width:${100 * finished / missions.length}%"></i></div>
      <p>${passed} of ${quizzes} quizzes</p><div class="bar"><i style="width:${100 * passed / quizzes}%"></i></div></article>`;
  }).join("");

  const signedIn = read("account")?.name;
  if (signedIn) $("certName").value = signedIn;
  const draw = () => $("certWho").textContent = $("certName").value.trim() || "";
  $("certName").addEventListener("input", draw); draw();
  $("certSummary").textContent = `completed ${doneAll} missions and passed ${quizAll} quizzes in ${markets} markets.`;
  $("certDate").textContent = new Date().toLocaleDateString(document.documentElement.lang === "es" ? "es" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  $("certDate").classList.add("noT");
  // A certificate needs at least one thing to certify.
  $("printBtn").disabled = !doneAll && !quizAll;
  $("printBtn").addEventListener("click", () => print());
})();
