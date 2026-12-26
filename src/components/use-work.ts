"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { Work, WorkFeatureInput, WorkFeaturePatch } from "@/lib/work";

type LoadState = "loading" | "ready" | "offline" | "error";
const snapshotKey = "ruangkerja:work-v1";

function readSnapshot(): Work[] | null {
  try {
    const snapshot: unknown = JSON.parse(localStorage.getItem(snapshotKey) ?? "null");
    return Array.isArray(snapshot) ? snapshot as Work[] : null;
  } catch {
    return null;
  }
}

function writeSnapshot(work: Work[]) {
  try {
    localStorage.setItem(snapshotKey, JSON.stringify(work));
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

export function useWork() {
  const [work, setWork] = useState<Work[] | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const abortList = useRef<AbortController>(null);
  const writing = useRef(false);
  const records = useRef<Work[] | null>(null);

  const commit = useCallback((items: Work[]) => {
    records.current = items;
    setWork(items);
    writeSnapshot(items);
  }, []);

  const refresh = useCallback(async () => {
    if (writing.current) return;
    abortList.current?.abort();
    const controller = new AbortController();
    abortList.current = controller;

    try {
      if (!navigator.onLine) throw new TypeError("offline");
      const items = await request<Work[]>(withBasePath("/api/work"), { signal: controller.signal });
      if (!controller.signal.aborted) {
        commit(items);
        setState("ready");
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const stored = records.current ?? readSnapshot();
      records.current = stored;
      setWork(stored);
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

  async function mutate(method: "POST" | "PUT" | "PATCH" | "DELETE", id: string | null, body?: object) {
    if (writing.current) return;
    writing.current = true;
    abortList.current?.abort();
    setSaving(true);

    try {
      const result = await request<Work | undefined>(withBasePath(id ? `/api/work/${id}` : "/api/work"), {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });

      const remaining = (records.current ?? []).filter((item) => item.id !== id && item.id !== result?.id);
      commit(result ? [result, ...remaining] : remaining);
      setNotice(
        method === "PATCH"
          ? body && "assigneeIds" in body && !("status" in body) && !("clientId" in body)
            ? "Penanggung jawab diperbarui."
            : body && "clientId" in body && !("status" in body) && !("assigneeIds" in body)
              ? "Client diperbarui."
              : "Status diperbarui."
          : {
              POST: "Pekerjaan ditambahkan.",
              PUT: "Perubahan disimpan.",
              DELETE: "Pekerjaan dihapus.",
            }[method],
      );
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

  async function mutateFeature(
    method: "POST" | "PATCH" | "DELETE",
    workId: string,
    featureId: string | null,
    body?: WorkFeatureInput | WorkFeaturePatch,
  ): Promise<Work | undefined> {
    if (writing.current) return undefined;
    writing.current = true;
    abortList.current?.abort();
    setSaving(true);

    try {
      const path = featureId ? `/api/work/${workId}/features/${featureId}` : `/api/work/${workId}/features`;
      const result = await request<Work>(withBasePath(path), {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });

      const current = records.current ?? [];
      const exists = current.some((item) => item.id === result.id);
      commit(exists ? current.map((item) => (item.id === result.id ? result : item)) : [result, ...current]);
      setNotice({
        POST: "Fitur ditambahkan.",
        PATCH: "Fitur diperbarui.",
        DELETE: "Fitur dihapus.",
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

  async function uploadAttachment(workId: string, featureId: string, file: File): Promise<Work | undefined> {
    if (writing.current) return undefined;
    writing.current = true;
    abortList.current?.abort();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const path = `/api/work/${workId}/features/${featureId}/attachments`;
      const result = await request<Work>(withBasePath(path), {
        method: "POST",
        body: formData,
      });

      const current = records.current ?? [];
      const exists = current.some((item) => item.id === result.id);
      commit(exists ? current.map((item) => (item.id === result.id ? result : item)) : [result, ...current]);
      setNotice("Berkas rujukan ditambahkan.");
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

  async function deleteAttachment(workId: string, featureId: string, attachmentId: string): Promise<Work | undefined> {
    if (writing.current) return undefined;
    writing.current = true;
    abortList.current?.abort();
    setSaving(true);

    try {
      const path = `/api/work/${workId}/features/${featureId}/attachments/${attachmentId}`;
      const result = await request<Work>(withBasePath(path), {
        method: "DELETE",
      });

      const current = records.current ?? [];
      const exists = current.some((item) => item.id === result.id);
      commit(exists ? current.map((item) => (item.id === result.id ? result : item)) : [result, ...current]);
      setNotice("Berkas rujukan dihapus.");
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

  return { work, state, saving, notice, mutate, mutateFeature, uploadAttachment, deleteAttachment, refresh };
}

