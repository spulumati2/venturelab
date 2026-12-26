// Send a result to a friend: the phone's share sheet, or copy to the clipboard.
async function shareResult(text, path, toast) {
  const url = new URL(path, location.href).href;
  try {
    if (navigator.share) await navigator.share({ title: "VentureLab", text: T(text), url });
    else { await navigator.clipboard.writeText(`${T(text)} ${url}`); toast("Copied. Paste it into a message."); }
  } catch (e) {
    if (e.name !== "AbortError") toast("Sharing did not work on this browser.");
  }
}
