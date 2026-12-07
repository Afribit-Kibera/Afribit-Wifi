import assert from "node:assert/strict";
import { test } from "node:test";
import { blinkPayLink, freeOnMesh, walletPayLinks } from "../lib/payments/wallet-links";

const INVOICE = "LNBC9640N1PTEST0";
const BLINK_ONLY = [{ id: "signal" }, { id: "blink" }];

test("each wallet gets its own link, so only that wallet opens", () => {
  const links = walletPayLinks(INVOICE, { fromAfribitApp: true, apps: BLINK_ONLY });
  assert.deepEqual(Object.fromEntries(links.map(link => [link.id, link.href])), {
    afribit: "afribit:lightning:lnbc9640n1ptest0",
    blink: "blink://lnbc9640n1ptest0",
    phoenix: "phoenix:lightning:lnbc9640n1ptest0",
    wos: "walletofsatoshi:lightning:lnbc9640n1ptest0",
    other: "lightning:lnbc9640n1ptest0",
  });
  assert.equal(blinkPayLink(INVOICE), "blink://lnbc9640n1ptest0");
});

test("the Afribit Wallet comes first in the Afribit app, and Blink elsewhere", () => {
  assert.deepEqual(walletPayLinks(INVOICE, { fromAfribitApp: true, apps: BLINK_ONLY }).map(link => link.id), ["afribit", "blink", "phoenix", "wos", "other"]);
  assert.deepEqual(walletPayLinks(INVOICE, { fromAfribitApp: false, apps: BLINK_ONLY }).map(link => link.id), ["blink", "afribit", "phoenix", "wos", "other"]);
  assert.deepEqual(walletPayLinks(INVOICE, { fromAfribitApp: false }).map(link => link.id), ["blink", "afribit", "wos", "phoenix", "other"]);
});

test("wallets that work on an unpaid Mesh come first; the rest are marked", () => {
  const links = walletPayLinks(INVOICE, { fromAfribitApp: false, apps: [{ id: "phoenix" }, { id: "blink" }] });
  assert.deepEqual(links.map(link => [link.id, link.freeOnMesh]), [["blink", true], ["phoenix", true], ["afribit", false], ["wos", false], ["other", true]]);
  assert.equal(walletPayLinks(INVOICE, { fromAfribitApp: true, apps: BLINK_ONLY })[0]?.freeOnMesh, false);
});

test("the walled garden decides what is free on the Mesh", () => {
  assert.equal(freeOnMesh("blink"), true);
  assert.equal(freeOnMesh("afribit"), true, "Afribit Wallet's servers are in the wallets list");
  assert.equal(freeOnMesh("wos"), true);
  assert.equal(freeOnMesh("phoenix"), false, "Phoenix needs ports other than 443");
  assert.deepEqual(walletPayLinks(INVOICE, { fromAfribitApp: true }).map(link => [link.id, link.freeOnMesh]),
    [["afribit", true], ["blink", true], ["wos", true], ["phoenix", false], ["other", true]]);
  assert.equal(freeOnMesh("wos", BLINK_ONLY), false);
});

test("anything but a Lightning invoice is refused", () => {
  for (const bad of ["https://evil.example/x", "lnbc1 javascript:alert(1)", "lightning:lnbc1", ""]) {
    assert.throws(() => walletPayLinks(bad, { fromAfribitApp: true }), bad);
    assert.throws(() => blinkPayLink(bad), bad);
  }
});
