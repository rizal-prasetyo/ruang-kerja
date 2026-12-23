"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { ClientInput, ClientSummary } from "@/lib/work";

type LoadState = "loading" | "ready" | "offline" | "error";
const snapshotKey = "ruangkerja:clients-v1";

function readSnapshot(): ClientSummary[] | null {
  try {
    const snapshot: unknown = JSON.parse(localStorage.getItem(snapshotKey) ?? "null");
    return Array.isArray(snapshot) ? snapshot as ClientSummary[] : null;
  } catch {
    return null;
  }
}

function writeSnapshot(clients: ClientSummary[]) {
  try {
    localStorage.setItem(snapshotKey, JSON.stringify(clients));
  } catch {
    // Storage may be unavailable. The database remains authoritative.
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? "Permintaan gagal. Coba lagi.");
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export function useClients() {
  const [clients, setClients] = useState<ClientSummary[] | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const abortList = useRef<AbortController>(null);
  const writing = useRef(false);
  const records = useRef<ClientSummary[] | null>(null);

  const commit = useCallback((items: ClientSummary[]) => {
    const sorted = [...items].sort((a, b) =>
      a.name.toLocaleLowerCase("id").localeCompare(b.name.toLocaleLowerCase("id")) || a.id.localeCompare(b.id),
    );
    records.current = sorted;
    setClients(sorted);
    writeSnapshot(sorted);
  }, []);

  const refresh = useCallback(async () => {
    if (writing.current) return;
    abortList.current?.abort();
    const controller = new AbortController();
    abortList.current = controller;

    try {
      if (!navigator.onLine) throw new TypeError("offline");
      const items = await request<ClientSummary[]>(withBasePath("/api/clients"), { signal: controller.signal });
      if (!controller.signal.aborted) {
        commit(items);
        setState("ready");
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const stored = records.current ?? readSnapshot();
      records.current = stored;
      setClients(stored);
      setState(error instanceof TypeError ? "offline" : "error");
    }
  }, [commit]);

  useEffect(() => {
    void refresh();
    const visibility = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      abortList.current?.abort();
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3600);
    return () => clearTimeout(timer);
  }, [notice]);

  async function mutate(method: "POST" | "PUT" | "DELETE", id: string | null, body?: ClientInput) {
    if (writing.current) return;
    writing.current = true;
    abortList.current?.abort();
    setSaving(true);

    try {
      const result = await request<ClientSummary | undefined>(withBasePath(id ? `/api/clients/${id}` : "/api/clients"), {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });

      const remaining = (records.current ?? []).filter((item) => item.id !== id && item.id !== result?.id);
      commit(result ? [...remaining, result] : remaining);
      setNotice({
        POST: "Client ditambahkan.",
        PUT: "Nama client diperbarui.",
        DELETE: "Client dihapus.",
      }[method]);
      return result;
    } catch (error) {
      if (error instanceof TypeError) {
        setState("offline");
        throw new Error("Server tidak terhubung. Sambungkan kembali dan coba lagi.");
      }
      throw error;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return { clients, state, saving, notice, mutate, refresh };
}
