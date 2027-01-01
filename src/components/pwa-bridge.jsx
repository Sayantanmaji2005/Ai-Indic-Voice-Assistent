"use client";

import { useEffect } from "react";

export function PwaBridge() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let registrationRef = null;
    const emitUpdateAvailable = () => {
      window.dispatchEvent(new CustomEvent("indica:app-update-available"));
    };

    const handleControllerChange = () => {
      emitUpdateAvailable();
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          registrationRef = reg;
          if (reg.waiting) {
            emitUpdateAvailable();
          }
          reg.addEventListener("updatefound", () => {
            const nextWorker = reg.installing;
            if (!nextWorker) return;
            nextWorker.addEventListener("statechange", () => {
              if (nextWorker.state === "installed" && navigator.serviceWorker.controller) {
                emitUpdateAvailable();
              }
            });
          });
        })
        .catch(() => {});

      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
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

    const checkSwUpdate = () => {
      registrationRef?.update?.().catch(() => {});
    };
    const updatePoll = setInterval(checkSwUpdate, 60000);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      clearInterval(updatePoll);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      }
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  return null;
}
