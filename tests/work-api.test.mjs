import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

function createLegacyDatabase(path) {
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      CREATE TABLE work (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 140),
        notes TEXT NOT NULL CHECK (length(notes) <= 2000),
        status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'pending', 'done')),
        due_date TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      INSERT INTO work VALUES (
        'legacy', 'Laporan bulanan', 'Catatan sebelumnya', 'doing', '2024-02-28',
        '2024-02-24T10:00:00.000Z', '2024-02-25T11:00:00.000Z'
      );
    `);
  } finally {
    db.close();
  }
}

async function startServer(path, t) {
  const listener = createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));

  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, WORKLIST_DB_PATH: path },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let output = "";
  server.stdout.on("data", (chunk) => { output += chunk; });
  server.stderr.on("data", (chunk) => { output += chunk; });
  const exited = once(server, "exit");
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) server.kill();
    await exited;
  });

  const url = `http://127.0.0.1:${port}/api/work`;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null || server.signalCode !== null) break;
    const response = await fetch(url, { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (response?.ok) return url;
    if (response) break;
    await pause(100);
  }
  assert.fail(`Server did not start successfully. Run npm run build before npm test.\n${output}`);
}

async function write(url, method, body, expectedStatus = 200) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, expectedStatus);
  return response.json();
}

test("preserves existing work and records real status transitions after migration", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-test-"));
  const path = join(dir, "work.sqlite");
  createLegacyDatabase(path);

  try {
    await t.test("update and delete via the production API", async (t) => {
      const url = await startServer(path, t);
      const [legacy] = await (await fetch(url)).json();
      assert.deepEqual(legacy, {
        id: "legacy",
        title: "Laporan bulanan",
        notes: "Catatan sebelumnya",
        status: "doing",
        dueDate: "2024-02-28",
        createdAt: "2024-02-24T10:00:00.000Z",
        updatedAt: "2024-02-25T11:00:00.000Z",
        activity: [],
      });

      const legacyUrl = `${url}/${legacy.id}`;
      const canceled = await write(legacyUrl, "PATCH", { status: "canceled" });
      assert.equal(canceled.status, "canceled");
      assert.deepEqual(canceled.activity.map(({ previousStatus, status }) => [previousStatus, status]), [["doing", "canceled"]]);
      assert.deepEqual((await write(legacyUrl, "PATCH", { status: "canceled" })).activity, canceled.activity);

      const edited = await write(legacyUrl, "PUT", {
        title: "Laporan bulanan final", notes: legacy.notes, dueDate: legacy.dueDate, status: "done",
      });
      assert.deepEqual(edited.activity.map(({ previousStatus, status }) => [previousStatus, status]), [
        ["doing", "canceled"], ["canceled", "done"],
      ]);
      assert.ok(edited.activity.every(({ at }) => Number.isFinite(Date.parse(at))));

      const added = await write(url, "POST", { title: "Rencana dibatalkan", status: "canceled" }, 201);
      assert.deepEqual(added.activity.map(({ previousStatus, status }) => [previousStatus, status]), [[null, "canceled"]]);
      assert.equal(added.activity[0].at, added.createdAt);
      assert.equal((await fetch(`${url}/${added.id}`, { method: "DELETE" })).status, 204);
      const remaining = await (await fetch(url)).json();
      assert.deepEqual(remaining, [edited]);
    });

    const db = new DatabaseSync(path, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 1);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_activity").get().total, 2);
    } finally {
      db.close();
    }
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
    rmdirSync(dir);
  }
});
