// The phone's Wi-Fi sign-in window rather than Chrome or Safari. Android's
// window is a WebView ("; wv)") that only follows http(s), tel: and sms:
// links, so it cannot open Blink or install Mesh. iOS's window has no "Safari/".
export function isSignInWindow(userAgent: string) {
  const ios = /iPhone|iPad|iPod/i.test(userAgent);
  return /CaptiveNetworkSupport|; wv\)/i.test(userAgent) || (ios && !/Safari\//.test(userAgent));
}

// Copies text, falling back for sign-in windows without the clipboard API.
export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* Try the older way. */ }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.append(field);
  field.select();
  let copied = false;
  try { copied = document.execCommand("copy"); } catch { copied = false; }
  field.remove();
  return copied;
}

const FROM_APP_KEY = "afribit-from-app";

// The Afribit app opens this site with ?from=afribit. The flag is kept for the
// visit (sessionStorage), since the buyer moves on to other pages. Storage can
// be missing in a sign-in window, so every step is guarded.
export function rememberFromAfribitApp(search: string) {
  try { if (new URLSearchParams(search).get("from") === "afribit") sessionStorage.setItem(FROM_APP_KEY, "1"); } catch { /* Not kept. */ }
}

export function isFromAfribitApp(search: string) {
  try { return new URLSearchParams(search).get("from") === "afribit" || sessionStorage.getItem(FROM_APP_KEY) === "1"; } catch { return false; }
}
