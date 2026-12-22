import type { Metadata } from "next";
import { UsersManager } from "@/components/users-manager";

export const metadata: Metadata = {
  title: "Master User — Ruangkerja",
  description: "Kelola daftar penanggung jawab pekerjaan di Ruangkerja.",
};

export default function UsersPage() {
  return <UsersManager />;
}
