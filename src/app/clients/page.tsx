import type { Metadata } from "next";
import { ClientsManager } from "@/components/clients-manager";

export const metadata: Metadata = {
  title: "Master Client — Ruangkerja",
  description: "Kelola daftar client proyek dan pekerjaan di Ruangkerja.",
};

export default function ClientsPage() {
  return <ClientsManager />;
}
