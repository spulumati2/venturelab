startMarket();
// This file is added by load.js, so the page may already have finished loading.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  const register = () => navigator.serviceWorker.register("./sw.js").catch(() => {});
  document.readyState === "complete" ? register() : addEventListener("load", register);
}
