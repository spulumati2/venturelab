// Filters the word list as you type.
document.getElementById("find").addEventListener("input", e => {
  const q = e.target.value.trim().toLowerCase(); let shown = 0;
  document.querySelectorAll(".glossary div").forEach(d => { d.hidden = !d.textContent.toLowerCase().includes(q); if (!d.hidden) shown++; });
  document.getElementById("none").hidden = shown > 0;
});
