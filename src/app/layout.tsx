import type { Metadata, Viewport } from "next";
import { withBasePath } from "@/lib/base-path";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ruangkerja — Catatan pekerjaan",
  description: "Catat pekerjaan dan pantau statusnya dalam satu tempat.",
  applicationName: "Ruangkerja",
  icons: { icon: withBasePath("/logo.svg"), apple: withBasePath("/icons/apple-touch-icon.png") },
  appleWebApp: { capable: true, title: "Ruangkerja", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f7f7fb" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}

