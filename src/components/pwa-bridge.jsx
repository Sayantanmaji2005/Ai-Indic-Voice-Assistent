"use client";

import { useEffect } from "react";

export function PwaBridge() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const notify = () => {
      window.dispatchEvent(new CustomEvent("indica:pwa-status"));
    };

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      window.__indicaInstallPrompt = e;
      notify();
    };

    const handleAppInstalled = () => {
      window.__indicaInstallPrompt = null;
      try {
        window.localStorage?.setItem("indica_desktop_auto_wake", "1");
        window.localStorage?.setItem("indica_wake_armed", "1");
      } catch {
        // ignore storage errors
      }
      window.dispatchEvent(new CustomEvent("indica:enable-desktop-wake"));
      notify();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  return null;
}
