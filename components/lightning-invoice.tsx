"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { walletPayLinks } from "@/lib/payments/wallet-links";
import { copyText, isFromAfribitApp, isSignInWindow } from "@/lib/browser";
import { formatKes } from "@/lib/utils";

export type LightningInvoiceView = {
  paymentRequest: string;
  amountSats: number;
  amountKes: number | null;
  savedKes: number;
  discountPercent: number;
  expiresAt: string;
  qrSvg: string;
};

const noop = () => () => {};

function left(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// A Lightning invoice. Tap the code to copy it; in Chrome or Safari (or the
// Afribit app), a wallet can open straight to it: the Afribit Wallet first when
// the app opened this page, else Blink, with every other wallet listed below.
// The Wi-Fi sign-in window cannot open other apps, so it names the wallets
// that work before a pass starts.
export function LightningInvoice({ invoice, pollError }: { invoice: LightningInvoiceView; pollError: boolean }) {
  const signInWindow = useSyncExternalStore(noop, () => isSignInWindow(navigator.userAgent), () => true);
  const fromApp = useSyncExternalStore(noop, () => isFromAfribitApp(window.location.search), () => false);
  const [first, ...others] = walletPayLinks(invoice.paymentRequest, { fromAfribitApp: fromApp });
  const [copied, setCopied] = useState<boolean | null>(null);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
  const remaining = now === null ? null : Date.parse(invoice.expiresAt) - now;
  const expired = remaining !== null && remaining <= 0;

  return <div className="flow-lightning">
    <div className="flow-lightning-head"><Image src="/images/payments/bitcoin.svg" alt="" width={34} height={34} unoptimized /><span>Bitcoin · Lightning</span></div>
    <h1 className="flow-heading">Pay with Bitcoin.</h1>
    <p className="flow-lightning-amount"><strong>{invoice.amountSats.toLocaleString("en-KE")} sats</strong>
      {invoice.amountKes ? <span>{formatKes(invoice.amountKes)}{invoice.savedKes > 0 ? <> · you save {formatKes(invoice.savedKes)}{invoice.discountPercent ? <span className="flow-save-stamp">SAVE {invoice.discountPercent}%</span> : null}</> : null}</span> : null}</p>
    <button type="button" className="flow-lightning-qr" data-copied={copied === true} disabled={expired}
      aria-label="Lightning invoice. Tap to copy." onClick={async () => setCopied(await copyText(invoice.paymentRequest))}>
      <span className="flow-lightning-code" dangerouslySetInnerHTML={{ __html: invoice.qrSvg }} />
      <span className="flow-lightning-tap">{copied ? <><Check size={15} aria-hidden="true" /> Copied</> : "Tap to copy"}</span>
    </button>
    <p className="flow-copy" role="status">{expired ? "This invoice has expired. Don’t pay it."
      : copied === false ? "Couldn’t copy. Scan the code with another phone instead."
      : copied ? "Now open your wallet, tap Send, then Paste."
      : signInWindow ? "Tap the code to copy it. Then open your wallet (Afribit, Blink or Wallet of Satoshi), tap Send, and Paste." : `Open ${first?.name ?? "your wallet"} to pay, or tap the code to copy it.`}</p>
    {!signInWindow && !expired && first ? <>
      <a className="flow-action" href={first.href}>Open {first.name}</a>
      {first.freeOnMesh ? null : <p className="flow-wallet-note">Needs mobile data until your pass starts.</p>}
      <section className="flow-wallets" aria-labelledby="flow-wallets-title">
        <h2 id="flow-wallets-title" className="flow-wallets-title">Or pay with</h2>
        <ul>{others.map(wallet => <li key={wallet.id}>
          <a className="flow-action secondary" href={wallet.href}>{wallet.name}</a>
          {wallet.freeOnMesh ? null : <span className="flow-wallet-note">Needs mobile data</span>}
        </li>)}</ul>
      </section>
    </> : null}
    <p className="flow-note" role="timer">{remaining !== null && !expired ? `Your internet starts by itself once you pay. Expires in ${left(remaining)}.` : ""}</p>
    {pollError ? <p className="flow-inline-status" role="status">We’ll keep checking. If you already paid, don’t pay again.</p> : null}
    <Link className="flow-stay" href="/?view=internet">Pay with M-Pesa instead</Link>
  </div>;
}
