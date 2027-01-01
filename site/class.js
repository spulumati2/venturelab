// Makes a class code and the links to hand out. Nothing is sent anywhere.
(() => {
  const $ = id => document.getElementById(id);
  const MARKETS = [["stocks", "Stock market"], ["bonds", "Bonds"], ["crypto", "Crypto"], ["fx", "Currencies and commodities"], ["property", "Real estate"], ["derivatives", "Options and futures"]];
  $("printSheet")?.addEventListener("click", () => {
    document.body.classList.add("print-sheet");
    addEventListener("afterprint", () => document.body.classList.remove("print-sheet"), { once: true });
    print();
  });
  $("makeCode").addEventListener("click", () => {
    // Letters and numbers that are hard to mix up.
    const set = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const code = [...crypto.getRandomValues(new Uint8Array(6))].map(n => set[n % set.length]).join("");
    $("classCode").textContent = code;
    $("classLinks").replaceChildren(...MARKETS.map(([id, name]) => {
      const li = document.createElement("li"), a = li.appendChild(document.createElement("a"));
      a.href = `market.html?m=${id}&class=${code}`; a.textContent = name;
      return li;
    }));
    $("classBox").hidden = false;
  });
})();
