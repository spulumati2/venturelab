// Turns the header's home link into a clearly labelled "Switch mode" menu.
(() => {
  const link = document.querySelector('.topbar .top-actions a[href="./"]');
  if (!link || !window.HTMLDialogElement) return;
  const modes = [['vc', 'vc.html', 'Venture capital'], ['stocks', 'market.html?m=stocks', 'Stock market'], ['bonds', 'market.html?m=bonds', 'Bonds'],
    ['crypto', 'market.html?m=crypto', 'Crypto'], ['fx', 'market.html?m=fx', 'Currencies and commodities'], ['property', 'market.html?m=property', 'Real estate'],
    ['derivatives', 'market.html?m=derivatives', 'Options and futures']];
  const q = new URLSearchParams(location.search).get('m');
  const here = /\/vc(\.html)?$/.test(location.pathname) ? 'vc' : modes.some(m => m[0] === q) ? q : 'stocks';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary mode-switch';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = link.querySelector('svg').outerHTML + '<b class="long">Switch mode</b><b class="short">Modes</b><i aria-hidden="true">▾</i>';
  // Other pages use this to offer a way back.
  try { localStorage.setItem('venturelab-last', here === 'vc' ? 'vc.html' : 'market.html?m=' + here); } catch {}

  const menu = document.createElement('dialog');
  menu.className = 'mode-menu';
  menu.setAttribute('aria-labelledby', 'modeMenuTitle');
  menu.innerHTML = '<h2 id="modeMenuTitle">Switch mode</h2><p class="soft">Each mode saves separately.</p><ul>' +
    modes.map(([id, href, name]) => `<li><a href="${href}"${id === here ? ' aria-current="page"' : ''}>${name}</a></li>`).join('') +
    '</ul><div class="button-row"><a class="ghost" href="./">Home page</a><button type="button" class="ghost">Close</button></div>';

  link.replaceWith(button);
  document.body.append(menu);
  button.addEventListener('click', () => menu.showModal());
  menu.querySelector('button').addEventListener('click', () => menu.close());
  menu.addEventListener('click', e => {
    if (e.target === menu || e.target.closest('[aria-current]')) { e.preventDefault(); menu.close(); }
  });
})();
