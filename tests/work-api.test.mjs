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

function createV1Database(path) {
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      CREATE TABLE work (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 140),
        notes TEXT NOT NULL CHECK (length(notes) <= 2000),
        status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        due_date TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      CREATE TABLE work_activity (
        id INTEGER PRIMARY KEY,
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        previous_status TEXT CHECK (previous_status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        occurred_at TEXT NOT NULL
      ) STRICT;
      INSERT INTO work VALUES (
        'v1-item', 'Evaluasi sprint', 'Ringkasan tim', 'doing', '2025-01-10',
        '2025-01-01T08:00:00.000Z', '2025-01-02T09:00:00.000Z'
      );
      INSERT INTO work_activity VALUES (1, 'v1-item', NULL, 'todo', '2025-01-01T08:00:00.000Z');
      INSERT INTO work_activity VALUES (2, 'v1-item', 'todo', 'doing', '2025-01-02T09:00:00.000Z');
      PRAGMA user_version = 1;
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

  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null || server.signalCode !== null) break;
    const response = await fetch(`${base}/api/work`, { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (response?.ok) return base;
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

test("migrates v0 database, manages master users, multi-assignees, and activity history", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-test-"));
  const path = join(dir, "work.sqlite");
  createLegacyDatabase(path);

  try {
    await t.test("v0 -> v2 migration, users CRUD, assignees history, delete guard", async (t) => {
      const base = await startServer(path, t);
      const workUrl = `${base}/api/work`;
      const usersUrl = `${base}/api/users`;

      const [legacy] = await (await fetch(workUrl)).json();
      assert.deepEqual(legacy, {
        id: "legacy",
        title: "Laporan bulanan",
        notes: "Catatan sebelumnya",
        status: "doing",
        dueDate: "2024-02-28",
        createdAt: "2024-02-24T10:00:00.000Z",
        updatedAt: "2024-02-25T11:00:00.000Z",
        assignees: [],
        activity: [],
      });

      const legacyUrl = `${workUrl}/${legacy.id}`;
      const canceled = await write(legacyUrl, "PATCH", { status: "canceled" });
      assert.equal(canceled.status, "canceled");
      assert.deepEqual(
        canceled.activity.map(({ kind, previousStatus, status }) => [kind, previousStatus, status]),
        [["status", "doing", "canceled"]],
      );
      assert.deepEqual((await write(legacyUrl, "PATCH", { status: "canceled" })).activity, canceled.activity);

      // Master User CRUD + validation
      await write(usersUrl, "POST", { name: "   " }, 400);
      const alice = await write(usersUrl, "POST", { name: "Alice" }, 201);
      const bob = await write(usersUrl, "POST", { name: "Bob" }, 201);
      const unused = await write(usersUrl, "POST", { name: "Cadangan" }, 201);
      assert.equal(alice.canDelete, true);
      await write(usersUrl, "POST", { name: "alice" }, 409);

      // Delete unused user succeeds
      assert.equal((await fetch(`${usersUrl}/${unused.id}`, { method: "DELETE" })).status, 204);

      // Create work with multiple assignees
      const added = await write(workUrl, "POST", {
        title: "Rencana dibatalkan",
        status: "canceled",
        assigneeIds: [alice.id, bob.id, alice.id],
      }, 201);
      assert.deepEqual(added.assignees.map((u) => u.name), ["Alice", "Bob"]);
      assert.equal(added.activity.length, 1);
      assert.equal(added.activity[0].kind, "created");
      assert.deepEqual(added.activity[0].assignees.map((u) => u.name), ["Alice", "Bob"]);

      // Edit work without assigneeIds keeps existing assignees
      const edited = await write(legacyUrl, "PUT", {
        title: "Laporan bulanan final",
        notes: legacy.notes,
        dueDate: legacy.dueDate,
        status: "done",
      });
      assert.deepEqual(
        edited.activity.map(({ kind, previousStatus, status }) => [kind, previousStatus, status]),
        [["status", "doing", "canceled"], ["status", "canceled", "done"]],
      );

      // Patch assignees on done work records activity & rejects repeated set
      const assigned = await write(legacyUrl, "PATCH", { assigneeIds: [alice.id] });
      assert.deepEqual(assigned.assignees.map((u) => u.id), [alice.id]);
      const lastEvent = assigned.activity.at(-1);
      assert.equal(lastEvent.kind, "assignees");
      assert.deepEqual(lastEvent.previousAssignees, []);
      assert.deepEqual(lastEvent.assignees.map((u) => u.id), [alice.id]);
      assert.deepEqual((await write(legacyUrl, "PATCH", { assigneeIds: [alice.id] })).activity, assigned.activity);

      // Cannot delete user assigned to done/canceled work
      const blockedWork = await fetch(`${usersUrl}/${alice.id}`, { method: "DELETE" });
      assert.equal(blockedWork.status, 409);

      // Rename user reflects immediately on work and activity
      const renamedAlice = await write(`${usersUrl}/${alice.id}`, "PUT", { name: "Alice Pratama" });
      assert.equal(renamedAlice.name, "Alice Pratama");
      const afterRename = await (await fetch(workUrl)).json();
      const renamedLegacy = afterRename.find((item) => item.id === "legacy");
      assert.deepEqual(renamedLegacy.assignees.map((u) => u.name), ["Alice Pratama"]);
      assert.deepEqual(renamedLegacy.activity.at(-1).assignees.map((u) => u.name), ["Alice Pratama"]);

      // Remove alice from legacy work -> still blocked from deletion due to history!
      const unassigned = await write(legacyUrl, "PATCH", { assigneeIds: [] });
      assert.deepEqual(unassigned.assignees, []);
      assert.equal(unassigned.activity.at(-1).previousAssignees[0].name, "Alice Pratama");
      assert.deepEqual(unassigned.activity.at(-1).assignees, []);

      // Delete the added work first, leaving Alice only in legacy work's history
      assert.equal((await fetch(`${workUrl}/${added.id}`, { method: "DELETE" })).status, 204);
      const userList = await (await fetch(usersUrl)).json();
      const aliceSummary = userList.find((u) => u.id === alice.id);
      const bobSummary = userList.find((u) => u.id === bob.id);
      assert.equal(aliceSummary.workCount, 0);
      assert.ok(aliceSummary.historyCount > 0);
      assert.equal(aliceSummary.canDelete, false);
      assert.equal(bobSummary.canDelete, true);

      assert.equal((await fetch(`${usersUrl}/${alice.id}`, { method: "DELETE" })).status, 409);
      assert.equal((await fetch(`${usersUrl}/${bob.id}`, { method: "DELETE" })).status, 204);

      // Deleting legacy work cascades activity & unlocks Alice deletion
      assert.equal((await fetch(legacyUrl, { method: "DELETE" })).status, 204);
      assert.equal((await fetch(`${usersUrl}/${alice.id}`, { method: "DELETE" })).status, 204);

      // Verify /users page responds with 200 HTML
      const usersPage = await fetch(`${base}/users`);
      assert.equal(usersPage.status, 200);
    });

    const db = new DatabaseSync(path, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 2);
      assert.equal(db.prepare("SELECT count(*) AS total FROM users").get().total, 0);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_activity").get().total, 0);
    } finally {
      db.close();
    }
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
    rmdirSync(dir);
  }
});

test("migrates v1 database to v2 preserving existing work and activity kinds", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-v1-test-"));
  const path = join(dir, "work.sqlite");
  createV1Database(path);

  try {
    await t.test("v1 -> v2 migration preserves work and activity kinds", async (t) => {
      const base = await startServer(path, t);
      const items = await (await fetch(`${base}/api/work`)).json();
      assert.equal(items.length, 1);
      assert.equal(items[0].id, "v1-item");
      assert.deepEqual(items[0].assignees, []);
      assert.deepEqual(
        items[0].activity.map(({ id, kind, previousStatus, status }) => [id, kind, previousStatus, status]),
        [
          [1, "created", null, "todo"],
          [2, "status", "todo", "doing"],
        ],
      );
    });
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
    rmdirSync(dir);
  }
});
