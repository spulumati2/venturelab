// On phones, pop-ups are bottom sheets: drag down to close, and grab them again at any moment.
(() => {
  // iPhone Safari only shows the pressed look when something listens for touches.
  document.addEventListener("touchstart", () => {}, { passive: true });

  const phone = matchMedia("(max-width:760px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const OMEGA = 2 * Math.PI / .3; // critically damped spring, settles in about 0.3s

  function sheet(box) {
    let y = 0, frame = 0, drag = null;
    const grip = document.createElement("div");
    grip.className = "grabber";
    grip.setAttribute("aria-hidden", "true"); // the Close button does the same job
    box.prepend(grip);

    const put = v => { y = v; box.style.translate = v ? `0 ${v}px` : ""; };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    // Moves from wherever the sheet is now, at the speed it already has.
    function spring(to, speed, done) {
      stop();
      const from = y - to, push = speed + OMEGA * from, start = performance.now();
      const step = now => {
        const t = Math.max(0, now - start) / 1000, left = (from + push * t) * Math.exp(-OMEGA * t);
        if (Math.abs(left) < .5 && t > .1) { put(to); frame = 0; done?.(); return; }
        put(to + left);
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    new MutationObserver(() => {
      stop(); drag = null;
      if (box.open && phone.matches && !still.matches) { put(box.offsetHeight); spring(0, 0); }
      else put(0);
    }).observe(box, { attributeFilter: ["open"] });

    box.addEventListener("pointerdown", e => {
      if (!phone.matches || !box.open || !e.isPrimary) return;
      const handle = e.target.closest(".grabber, .card-top");
      if (!handle || e.target.closest("button, a, input")) return;
      stop();
      drag = { from: e.clientY - y, seen: [[e.timeStamp, e.clientY]] };
      // Captured on the handle, so letting go is not read as a tap on the dimmed background.
      handle.setPointerCapture(e.pointerId);
    });
    box.addEventListener("pointermove", e => {
      if (!drag) return;
      const move = e.clientY - drag.from, h = box.offsetHeight;
      // Pulling up past the top resists more the further you go.
      put(move >= 0 ? move : (move * h * .55) / (h + .55 * -move));
      drag.seen.push([e.timeStamp, e.clientY]);
      if (drag.seen.length > 5) drag.seen.shift();
    });
    const release = e => {
      if (!drag) return;
      const [t0, y0] = drag.seen[0], quick = e.timeStamp - drag.seen.at(-1)[0] < 80;
      const speed = quick && e.timeStamp > t0 ? (e.clientY - y0) / (e.timeStamp - t0) * 1000 : 0;
      drag = null;
      // Where a flick would carry it decides whether it closes.
      const h = box.offsetHeight, close = e.type === "pointerup" && y + speed * .2 > Math.min(h * .4, 240);
      if (still.matches) { put(0); if (close) box.close(); return; }
      spring(close ? h : 0, speed, close ? () => box.close() : null);
    };
    box.addEventListener("pointerup", release);
    box.addEventListener("pointercancel", release);
  }

  const seen = new WeakSet();
  const find = () => document.querySelectorAll("dialog.modal").forEach(d => { if (!seen.has(d)) { seen.add(d); sheet(d); } });
  addEventListener("DOMContentLoaded", () => { find(); new MutationObserver(find).observe(document.body, { childList: true }); });
})();
