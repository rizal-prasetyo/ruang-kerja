"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { basePath, withBasePath } from "@/lib/base-path";

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt>();
  const [installed, setInstalled] = useState(false);
  const [instructions, setInstructions] = useState(false);
  const installButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const checkInstalled = () => setInstalled(
      display.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
    );
    const capturePrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const finish = () => { setInstalled(true); setPrompt(undefined); };

    checkInstalled();
    display.addEventListener("change", checkInstalled);
    window.addEventListener("beforeinstallprompt", capturePrompt);
    window.addEventListener("appinstalled", finish);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const scope = basePath ? `${basePath}/` : "/";
      void navigator.serviceWorker.register(withBasePath("/sw.js"), { scope, updateViaCache: "none" }).catch((error: unknown) => {
        console.warn("Ruangkerja tidak dapat menyiapkan akses offline.", error);
      });
    }

    return () => {
      display.removeEventListener("change", checkInstalled);
      window.removeEventListener("beforeinstallprompt", capturePrompt);
      window.removeEventListener("appinstalled", finish);
    };
  }, []);

  async function install() {
    if (!prompt) {
      setInstructions(true);
      return;
    }

    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch {
      setInstructions(true);
    } finally {
      setPrompt(undefined);
    }
  }

  if (installed) return null;

  return (
    <>
      <Button ref={installButton} variant="outline" size="sm" className="install-button" onClick={install}>
        <Download aria-hidden="true" /><span>Pasang aplikasi</span>
      </Button>
      <Dialog open={instructions} onOpenChange={setInstructions}>
        <DialogContent onCloseAutoFocus={(event) => {
          event.preventDefault();
          installButton.current?.focus();
        }}>
          <div className="dialog-heading">
            <span className="dialog-icon"><Download aria-hidden="true" size={21} /></span>
            <DialogTitle className="dialog-title">Pasang Ruangkerja</DialogTitle>
            <DialogDescription className="dialog-description">Buka Ruangkerja langsung dari layar utama atau desktop.</DialogDescription>
          </div>
          <ul className="install-options">
            <li><strong>Chrome atau Edge</strong><span>Buka menu browser dan pilih opsi untuk menginstal aplikasi.</span></li>
            <li><strong>Safari di iPhone atau iPad</strong><span>Ketuk Bagikan <Share aria-hidden="true" size={15} /> lalu pilih Tambahkan ke Layar Utama.</span></li>
          </ul>
          <div className="dialog-actions"><Button onClick={() => setInstructions(false)}>Mengerti</Button></div>
        </DialogContent>
      </Dialog>
    </>
  );
}

