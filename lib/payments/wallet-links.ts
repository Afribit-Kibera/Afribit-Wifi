// Links that open a wallet app with a Lightning invoice ready to pay.
//
// Each wallet listens for its own link, so a button opens that wallet and no other:
//   Afribit  afribit:lightning:<invoice>         (the Afribit app's Wallet)
//   Blink    blink://<invoice>
//   Phoenix  phoenix:lightning:<invoice>
//   WoS      walletofsatoshi:lightning:<invoice>
//   Other    lightning:<invoice>                   (Fedi and any other wallet; the phone asks which)
//
// An unpaid Mesh device reaches only the servers in lib/free-access.json
// (apps and wallets, applied by scripts/mesh/free_access.py), so a wallet whose
// servers are not there needs mobile data to pay. `freeOnMesh` says which is
// which. Phoenix needs ACINQ's node on port 9735 and a random community chain
// server on 50002, and Fedi each federation's own servers, so neither fits a
// host list limited to TCP 443.
import freeAccess from "@/lib/free-access.json";

const INVOICE = /^ln(bc|tb|bcrt)[0-9a-z]+$/i;

export type WalletId = "afribit" | "blink" | "phoenix" | "wos" | "other";

export type WalletLink = { id: WalletId; name: string; href: string; freeOnMesh: boolean };

const WALLETS: ReadonlyArray<{ id: WalletId; name: string; link: (invoice: string) => string }> = [
  { id: "afribit", name: "Afribit Wallet", link: invoice => `afribit:lightning:${invoice}` },
  { id: "blink", name: "Blink", link: invoice => `blink://${invoice}` },
  { id: "phoenix", name: "Phoenix", link: invoice => `phoenix:lightning:${invoice}` },
  { id: "wos", name: "Wallet of Satoshi", link: invoice => `walletofsatoshi:lightning:${invoice}` },
  { id: "other", name: "Another wallet (Fedi and others)", link: invoice => `lightning:${invoice}` },
];

function invoiceFor(paymentRequest: string) {
  if (!INVOICE.test(paymentRequest)) throw new Error("Not a Lightning invoice");
  return paymentRequest.toLowerCase();
}

const FREE: ReadonlyArray<{ id: string }> = [...freeAccess.apps, ...freeAccess.wallets];

/** True when an unpaid Mesh device can reach the wallet's servers. */
export function freeOnMesh(id: WalletId, apps: ReadonlyArray<{ id: string }> = FREE) {
  return apps.some(app => app.id === id);
}

export function blinkPayLink(paymentRequest: string) {
  return `blink://${invoiceFor(paymentRequest)}`;
}

/**
 * The wallet buttons for an invoice, best first. Opened from the Afribit app,
 * its own Wallet comes first; anywhere else Blink does, with the Afribit Wallet
 * next for people who have the app but opened this page in their browser.
 * Wallets that work on an unpaid Mesh come before those that need mobile data.
 */
export function walletPayLinks(paymentRequest: string, { fromAfribitApp, apps = FREE }: { fromAfribitApp: boolean; apps?: ReadonlyArray<{ id: string }> }): WalletLink[] {
  const invoice = invoiceFor(paymentRequest);
  const links = WALLETS.map(wallet => ({ id: wallet.id, name: wallet.name, href: wallet.link(invoice), freeOnMesh: wallet.id === "other" || freeOnMesh(wallet.id, apps) }));
  // "Another wallet" stays last: which servers it needs depends on the wallet.
  const lead: WalletId = fromAfribitApp ? "afribit" : "blink";
  const rank = (link: WalletLink) => (link.id === lead ? 0 : link.id === "other" ? 3 : link.freeOnMesh ? 1 : 2);
  return links.map((link, index) => ({ link, index })).sort((a, b) => rank(a.link) - rank(b.link) || a.index - b.index).map(({ link }) => link);
}
