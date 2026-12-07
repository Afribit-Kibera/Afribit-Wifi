"use client";

import { useEffect } from "react";
import { rememberFromAfribitApp } from "@/lib/browser";

// Remembers that the Afribit app opened this site, so the Lightning page can
// offer the app's own Wallet first. Renders nothing.
export function FromAfribitApp() {
  useEffect(() => rememberFromAfribitApp(window.location.search), []);
  return null;
}
