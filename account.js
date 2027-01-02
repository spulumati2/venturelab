// Optional accounts: log in with a username so progress follows you to any device.
// Guests can still play. Nothing here runs unless accounts are turned on in the Worker.
(() => {
  const URL_ = window.VENTURELAB_AI_URL;
  if (!URL_ || !window.crypto?.subtle) return;
  const api = new URL("account", URL_).href;
  const GAMES = ["venturelab-save", "venturelab-basics", "venturelab-paycheck", ..."stocks bonds crypto fx property derivatives".split(" ").map(m => "venturelab-" + m), "venturelab-report"];
  const SETTINGS = ["venturelab-level", "venturelab-tz", "venturelab-lang", "venturelab-theme"];
  const SESSION = "venturelab-account";
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }
  };
  // Class challenge games and finished tutorials have their own names, so they are found by their start.
  const isClass = k => /^venturelab-class-[\w-]+$/.test(k), isTour = k => /^venturelab-tour-[\w-]+$/.test(k);
  const stored = () => { try { return Object.keys(localStorage).sort(); } catch { return []; } };
  // `play` is what someone did in the game. Settings are saved too, but never cause a question.
  const playKeys = () => [...GAMES, ...stored().filter(isClass)];
  const pack = keys => { const out = {}; keys.forEach(k => { const v = store.get(k); if (v !== null) out[k] = v; }); return JSON.stringify(out); };
  const snapshot = () => pack([...playKeys(), ...SETTINGS, ...stored().filter(isTour)]);
  const mark = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return `${text.length}:${h >>> 0}`; };
  const session = () => { try { const s = JSON.parse(store.get(SESSION)); return s?.token ? s : null; } catch { return null; } };
  const keep = s => store.set(SESSION, s && JSON.stringify(s));
  // Taken before the page's own scripts run, so opening a page does not look like playing.
  const atLoad = pack(playKeys());
  const say = s => (window.T ? window.T(s) : s);
  const hidden = location.protocol === "file:";

  async function call(body) {
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const out = await res.json().catch(() => ({ error: "down" }));
    return { status: res.status, ...out };
  }
  // The password never leaves the device: only this slow one-way scramble of it does.
  async function scramble(name, password, rounds) {
    const enc = new TextEncoder(), key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("venturelab:" + name.toLowerCase()), iterations: rounds }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  // Ask how strongly this name is scrambled. A server that does not know the question uses the old number.
  async function strength(name) {
    const out = await call({ action: "rounds", name });
    return out.status === 200 ? { now: out.rounds, best: 600000 } : { now: 310000, best: 310000 };
  }
  const EASY = ["password", "password1", "password123", "12345678", "123456789", "1234567890", "qwerty123", "qwertyuiop", "iloveyou", "11111111", "abc12345", "venturelab", "letmein1", "football1", "baseball1", "sunshine1"];

  let stopped = false, busy = null;
  // Put the account's progress on this device and reload so the page shows it.
  function apply(data, version) {
    let saved; try { saved = JSON.parse(data); } catch { return; }
    stopped = true;
    new Set([...playKeys(), ...Object.keys(saved).filter(isClass)]).forEach(k => store.set(k, typeof saved[k] === "string" ? saved[k] : null));
    // A setting the account has never saved stays as it is on this device.
    Object.keys(saved).filter(k => SETTINGS.includes(k) || isTour(k)).forEach(k => { if (typeof saved[k] === "string") store.set(k, saved[k]); });
    keep({ ...session(), version, ...marks() });
    location.reload();
  }
  const marks = () => ({ mark: mark(snapshot()), play: mark(pack(playKeys())) });
  // Sessions from before this change only have `mark`, which covered the games alone.
  const played = (s, now) => mark(now) !== (s.play ?? s.mark);
  function expired() { keep(null); draw(); note("Please log in again."); }
  function otherDevice(data, version) {
    if (confirm(say("You played on another device. Use that progress? Choose Cancel to keep the progress on this device."))) return apply(data, version);
    keep({ ...session(), version, mark: "", play: "" });
  }

  async function push() {
    const s = session();
    if (!s || stopped) return true;
    if (busy) return busy;
    const data = snapshot(), now = mark(data), play = mark(pack(playKeys()));
    if (now === s.mark) return true;
    busy = (async () => {
      try {
        const out = await call({ action: "save", token: s.token, version: s.version, data });
        if (out.status === 200) { keep({ ...session(), version: out.version, mark: now, play, at: Date.now() }); return true; }
        if (out.status === 401) expired();
        // Only a setting changed here, so there is nothing to lose by taking the newer progress.
        if (out.status === 409) played(session(), pack(playKeys())) ? otherDevice(out.data, out.version) : apply(out.data, out.version);
        return false;
      } catch { return false; }
    })().finally(() => busy = null);
    return busy;
  }

  async function pull(first) {
    const s = session();
    if (!s || stopped) return;
    try {
      const out = await call({ action: "load", token: s.token, version: s.version });
      if (out.status === 401) return expired();
      if (out.status !== 200) return;
      if (out.version === s.version) return void push();
      const unsaved = played(s, first ? atLoad : pack(playKeys()));
      unsaved ? otherDevice(out.data, out.version) : apply(out.data, out.version);
    } catch {}
  }

  // ---------- screen ----------
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const person = '<svg class="account-icon" viewBox="0 0 256 256" aria-hidden="true"><path d="M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z"/></svg>';
  let button, box, view;

  function note(text) {
    const n = el('<div class="account-note" role="status"></div>');
    n.textContent = text; document.body.append(n); setTimeout(() => n.remove(), 4000);
  }
  function welcome(s, how) {
    const line = el(`<p class="welcome"><span>${how}</span> <b class="noT"></b></p>`);
    line.querySelector("b").textContent = s.name;
    return line;
  }

  function draw() {
    const s = session();
    button.innerHTML = person + (s ? `<span class="noT"></span>` : "<span>Log in</span>");
    if (s) button.querySelector(".noT").textContent = s.name;
    button.setAttribute("aria-label", s ? "Your account" : "Log in or create an account");
    button.classList.toggle("in", !!s);
    document.querySelector(".picker .welcome")?.remove();
    const home = document.querySelector("main.picker h1");
    if (s && home) home.before(welcome(s, "Welcome back,"));
  }

  const field = (id, label, type, extra = "") => `<label class="field" for="${id}"><span>${label}</span><input id="${id}" type="${type}" required ${extra}></label>`;
  const nameField = field("accName", "Username", "text", 'autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="20"');
  const passField = (label, auto) => field("accPass", label, "password", `autocomplete="${auto}" minlength="8" maxlength="100"`);
  const tabs = on => `<div class="ranges account-tabs" role="group">${[["login", "Log in"], ["signup", "Create account"], ["reset", "Forgot password"]].map(([v, t]) => `<button type="button" data-acc="${v}" class="${on === v ? "on" : ""}" aria-pressed="${on === v}">${t}</button>`).join("")}</div>`;
  const screens = {
    login: () => `${tabs("login")}<form>${nameField}${passField("Password", "current-password")}<p class="note">Logging in replaces the progress on this device with your account's progress.</p><p class="account-error" role="alert"></p><button class="primary" type="submit">Log in</button></form>`,
    signup: () => `${tabs("signup")}<form>${nameField}<p class="soft account-hint">Letters, numbers and _ only. Do not use your real name.</p>${passField("Password (8 or more characters)", "new-password")}<p class="note">Your progress on this device is saved to the new account. We keep only your username, a scrambled password, your game progress and your settings. <a href="privacy.html">Privacy</a></p><p class="account-error" role="alert"></p><button class="primary" type="submit">Create account</button></form>`,
    reset: () => `${tabs("reset")}<form>${nameField}${field("accCode", "Recovery code", "text", 'autocomplete="off" autocapitalize="none" spellcheck="false"')}${passField("New password", "new-password")}<p class="account-error" role="alert"></p><button class="primary" type="submit">Set new password</button></form>`,
    code: code => `<p>Write this recovery code down and keep it somewhere safe. It is the only way back in if you forget your password, and it is shown once.</p><p class="recovery noT">${code}</p><div class="account-actions"><button class="secondary" type="button" data-acc="copy">Copy code</button><button class="secondary" type="button" data-acc="download">Download as a file</button></div><button class="primary" type="button" data-acc="done">I saved it</button>`,
    me: () => `<p class="soft">Your progress saves to this account while you play.</p><p class="account-error" role="alert"></p><div class="account-actions"><button class="primary" type="button" data-acc="save">Save now</button><button class="secondary" type="button" data-acc="logout">Log out</button><button class="ghost" type="button" data-acc="everywhere">Log out on every device</button></div><details class="account-delete"><summary>Get a new recovery code</summary><p>Use this if you lost your code. The old one stops working.</p><form data-form="code">${passField("Password", "current-password")}<button class="secondary" type="submit">Make a new code</button></form></details><details class="account-delete"><summary>Delete account</summary><p>This removes your username and saved progress from the server. Progress on this device stays.</p><form>${passField("Password", "current-password")}<button class="ghost danger" type="submit">Delete my account</button></form></details>`
  };

  function show(name, extra) {
    view = name;
    const s = session();
    const title = { login: "Your account", signup: "Your account", reset: "Your account", code: "Your recovery code", me: "Your account" }[name];
    box.querySelector("h2").textContent = title;
    box.querySelector(".account-body").innerHTML = screens[name](extra);
    if (name === "me" && s) box.querySelector(".account-body").prepend(welcome(s, "Logged in as"));
    if (!box.open) box.showModal();
  }

  const problems = { name: "Use 3 to 20 letters, numbers or _. No email addresses or phone numbers.", password: "Use 8 or more characters.", taken: "That username is taken.", wrong: "That did not match. Check and try again.", locked: "Too many tries. Wait 15 minutes.", slow: "Too many new accounts from here. Try later.", big: "Your save is too large to upload.", easy: "That password is too easy to guess. Pick another.", session: "Please log in again.", human: "The bot check did not pass. Reload the page and try again." };
  const fail = out => { const p = box.querySelector(".account-error"); if (p) p.textContent = problems[out?.error] || "Could not reach the account server. Try again."; };

  async function submit(e) {
    e.preventDefault();
    const form = e.target, send = form.querySelector('[type="submit"]'), value = id => form.querySelector("#" + id)?.value || "";
    send.disabled = true;
    try {
      const password = value("accPass");
      if (view === "me" && form.dataset.form === "code") {
        const s = session();
        const out = await call({ action: "code", token: s.token, key: await scramble(s.name, password, (await strength(s.name)).now) });
        if (out.status !== 200) return fail(out);
        box.load = () => box.close();
        return show("code", out.code);
      }
      if (view === "me") {
        const s = session();
        const out = await call({ action: "delete", token: s.token, key: await scramble(s.name, password, (await strength(s.name)).now) });
        if (out.status !== 200) return fail(out);
        keep(null); draw(); box.close(); return note("Account deleted.");
      }
      const name = value("accName").trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(name) || (name.match(/\d/g) || []).length >= 7) return fail({ error: "name" });
      if (view !== "login" && (EASY.includes(password.toLowerCase()) || password.toLowerCase() === name.toLowerCase())) return fail({ error: "easy" });
      const level = await strength(name), rounds = view === "login" ? level.now : level.best;
      const newKey = view === "login" && level.now < level.best ? await scramble(name, password, level.best) : undefined;
      const data = snapshot(), sent = mark(data), sentPlay = mark(pack(playKeys()));
      const human = view === "signup" ? await window.botCheck?.(form) : undefined;
      const out = await call({ action: view, human, name, key: await scramble(name, password, rounds), newKey, rounds, code: value("accCode"), data: view === "signup" ? data : undefined });
      if (out.status !== 200) return fail(out);
      const empty = view !== "signup" && out.data === "{}";
      keep({ name: out.name, token: out.token, version: out.version, ...(view === "signup" ? { mark: sent, play: sentPlay } : empty ? { mark: "", play: "" } : marks()), at: Date.now() });
      draw();
      const finish = () => view === "signup" || empty ? (box.close(), note("Saved."), push()) : apply(out.data, out.version);
      if (out.code) { const after = view === "signup" || empty; show("code", out.code); box.dataset.after = after ? "stay" : "load"; box.load = () => after ? (box.close(), note("Account created."), push()) : apply(out.data, out.version); }
      else finish();
    } catch { fail(); }
    finally { send.disabled = false; }
  }

  async function click(e) {
    const what = e.target.closest("[data-acc]")?.dataset.acc;
    if (!what) return;
    if (what === "close") return box.close();
    if (screens[what] && what !== "code") return show(what);
    if (what === "done") return box.load();
    if (what === "copy" || what === "download") {
      const code = box.querySelector(".recovery").textContent, pressed = e.target.closest("[data-acc]");
      if (what === "copy") { try { await navigator.clipboard.writeText(code); note("Copied."); } catch { note("Could not copy. Write it down instead."); } return; }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([`VentureLab recovery code: ${code}\n`], { type: "text/plain" }));
      link.download = "venturelab-recovery-code.txt"; pressed.after(link); link.click(); link.remove();
      return;
    }
    if (what === "save") { if (await push()) { box.close(); note("Saved."); } else fail(); }
    if (what === "everywhere" && !confirm(say("Log out on every device, including this one?"))) return;
    if (what === "logout" || what === "everywhere") {
      if (!await push() && !confirm(say("Could not save your latest progress. Log out anyway?"))) return;
      const s = session(); stopped = true;
      if (s) await call({ action: what === "everywhere" ? "logoutall" : "logout", token: s.token }).catch(() => {});
      // Clear this device so the next person on a shared computer starts fresh.
      keep(null); playKeys().forEach(k => store.set(k, null)); location.reload();
    }
  }

  async function start() {
    if (hidden) return;
    let on = !!session();
    if (!on) {
      try { on = sessionStorage.getItem("venturelab-accounts") === "1" || (await call({ action: "status" })).status === 200; if (on) sessionStorage.setItem("venturelab-accounts", "1"); } catch {}
    }
    if (!on) return;
    button = el('<button type="button" class="ghost account-btn"></button>');
    const theme = document.getElementById("themeBtn");
    if (theme) theme.before(button); else document.querySelector("main")?.prepend(button);
    box = el('<dialog class="modal account-modal" aria-labelledby="accountTitle"><button class="modal-close" type="button" data-acc="close" aria-label="Close">×</button><div class="account-inside"><h2 id="accountTitle"></h2><div class="account-body"></div></div></dialog>');
    document.body.append(box);
    box.addEventListener("click", click);
    box.addEventListener("submit", submit);
    // Closing the recovery code screen any other way still finishes signing in.
    box.addEventListener("close", () => { if (view === "code") { view = ""; box.load(); } });
    button.addEventListener("click", () => show(session() ? "me" : "login"));
    draw();
    const s = session();
    if (s && !document.querySelector("main.picker")) {
      try { if (!sessionStorage.getItem("venturelab-welcomed")) { sessionStorage.setItem("venturelab-welcomed", "1"); const w = welcome(s, "Welcome back,"); w.className = "account-note"; w.setAttribute("role", "status"); document.body.append(w); setTimeout(() => w.remove(), 4000); } } catch {}
    }
    await pull(true);
    setInterval(push, 5000);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" ? push() : pull());
  }
  addEventListener("DOMContentLoaded", start);
})();
