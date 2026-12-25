"use client";
import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";

type Prompt = Event & { prompt: () => Promise<void> };

/** Registers the service worker (production only). Renders nothing. */
export default function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

/** Shown only when the browser offers to install the app. */
export function InstallButton() {
  const [ev, setEv] = useState<Prompt | null>(null);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEv(e as Prompt); };
    const done = () => setEv(null);
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", h); window.removeEventListener("appinstalled", done); };
  }, []);
  if (!ev) return null;
  return (
    <button className="btn sm install" aria-label="Εγκατάσταση εφαρμογής" onClick={async () => { await ev.prompt(); setEv(null); }}>
      <Download className="i" aria-hidden /><span className="lbl">Εγκατάσταση</span>
    </button>
  );
}

/** iPhone has no install prompt: show a one-time hint for Safari's "Add to Home Screen". */
export function IosHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (ios && !standalone && !localStorage.getItem("ios-hint")) setShow(true);
  }, []);
  if (!show) return null;
  return (
    <div className="card cluster" role="note">
      <Share className="i" aria-hidden />
      <span className="grow" style={{ fontSize: 14 }}>
        Για να την έχεις σαν εφαρμογή στο iPhone: πάτα <b>Κοινοποίηση</b> και μετά <b>«Προσθήκη στην οθόνη Αφετηρίας»</b> (Add to Home Screen).
      </span>
      <button className="btn sm" onClick={() => { localStorage.setItem("ios-hint", "1"); setShow(false); }}>Εντάξει</button>
    </div>
  );
}
