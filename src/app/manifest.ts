import type { MetadataRoute } from "next";
import { basePath, withBasePath } from "@/lib/base-path";

export default function manifest(): MetadataRoute.Manifest {
  const scope = basePath ? `${basePath}/` : "/";
  return {
    id: withBasePath("/"),
    name: "Ruangkerja — Catatan pekerjaan",
    short_name: "Ruangkerja",
    description: "Catat pekerjaan dan pantau statusnya dalam satu tempat.",
    lang: "id",
    start_url: withBasePath("/"),
    scope,
    display: "standalone",
    background_color: "#f7f7fb",
    theme_color: "#f7f7fb",
    icons: [
      { src: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
