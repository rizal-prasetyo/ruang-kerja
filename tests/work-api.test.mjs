import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readdirSync, rmdirSync, rmSync } from "node:fs";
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

function createV2Database(path) {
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
      CREATE TABLE users (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      CREATE UNIQUE INDEX users_name_unique ON users(lower(name));
      CREATE TABLE work_assignee (
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        PRIMARY KEY (work_id, user_id)
      ) STRICT;
      CREATE TABLE work_activity (
        id INTEGER PRIMARY KEY,
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('created', 'status', 'assignees')),
        previous_status TEXT CHECK (previous_status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        status TEXT CHECK (status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        occurred_at TEXT NOT NULL
      ) STRICT;
      CREATE TABLE work_activity_user (
        activity_id INTEGER NOT NULL REFERENCES work_activity(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        direction TEXT NOT NULL CHECK (direction IN ('previous', 'next')),
        PRIMARY KEY (activity_id, direction, user_id)
      ) STRICT;
      CREATE TRIGGER work_created AFTER INSERT ON work
      BEGIN
        INSERT INTO work_activity (work_id, kind, status, occurred_at)
        VALUES (NEW.id, 'created', NEW.status, NEW.created_at);
      END;
      CREATE TRIGGER work_status_changed AFTER UPDATE OF status ON work
      WHEN OLD.status <> NEW.status
      BEGIN
        INSERT INTO work_activity (work_id, kind, previous_status, status, occurred_at)
        VALUES (NEW.id, 'status', OLD.status, NEW.status, NEW.updated_at);
      END;
      INSERT INTO users VALUES ('u1', 'Rizal', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
      INSERT INTO work VALUES (
        'v2-proj', 'Aplikasi Inventaris', 'Proyek v2', 'todo', '2026-05-01',
        '2026-01-02T00:00:00.000Z', '2026-01-02T00:00:00.000Z'
      );
      INSERT INTO work_assignee VALUES ('v2-proj', 'u1');
      INSERT INTO work_activity_user VALUES (1, 'u1', 'next');
      PRAGMA user_version = 2;
    `);
  } finally {
    db.close();
  }
}

async function startServer(path, t, uploadDir) {
  const listener = createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));

  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: {
      ...process.env,
      WORKLIST_DB_PATH: path,
      ...(uploadDir ? { WORKLIST_UPLOAD_DIR: uploadDir } : {}),
    },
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
    await t.test("v0 -> v4 migration, users CRUD, assignees history, delete guard", async (t) => {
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
        clientId: null,
        client: null,
        createdAt: "2024-02-24T10:00:00.000Z",
        updatedAt: "2024-02-25T11:00:00.000Z",
        assignees: [],
        features: [],
        featureProgress: null,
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
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 6);
      assert.equal(db.prepare("SELECT count(*) AS total FROM users").get().total, 0);
      assert.equal(db.prepare("SELECT count(*) AS total FROM clients").get().total, 0);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_activity").get().total, 0);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_feature").get().total, 0);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_feature_attachment").get().total, 0);
    } finally {
      db.close();
    }
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
    rmdirSync(dir);
  }
});

test("migrates v1 database to v3 preserving existing work and activity kinds", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-v1-test-"));
  const path = join(dir, "work.sqlite");
  createV1Database(path);

  try {
    await t.test("v1 -> v3 migration preserves work and activity kinds", async (t) => {
      const base = await startServer(path, t);
      const items = await (await fetch(`${base}/api/work`)).json();
      assert.equal(items.length, 1);
      assert.equal(items[0].id, "v1-item");
      assert.deepEqual(items[0].assignees, []);
      assert.deepEqual(items[0].features, []);
      assert.equal(items[0].featureProgress, null);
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

test("migrates v2 database to v3 and auto-syncs project progress and status from features", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-v2-test-"));
  const path = join(dir, "work.sqlite");
  createV2Database(path);

  try {
    await t.test("feature CRUD, sync derivation, canceled exclusion, 409 lock, unlock, and cascade delete", async (t) => {
      const base = await startServer(path, t);
      const workUrl = `${base}/api/work`;

      // v2 data preserved
      const [proj] = await (await fetch(workUrl)).json();
      assert.equal(proj.id, "v2-proj");
      assert.deepEqual(proj.assignees.map((u) => u.name), ["Rizal"]);
      assert.deepEqual(proj.features, []);
      assert.equal(proj.featureProgress, null);

      const projUrl = `${workUrl}/${proj.id}`;
      const featUrl = `${projUrl}/features`;

      // Create work directly with features -> parent status auto-derived
      const seeded = await write(workUrl, "POST", {
        title: "Portal Internal",
        status: "todo",
        features: [
          { title: "Autentikasi", status: "done" },
          { title: "Dashboard", status: "todo" },
        ],
      }, 201);
      assert.equal(seeded.status, "doing");
      assert.equal(seeded.featureProgress.percent, 50);
      assert.equal(seeded.featureProgress.activeTotal, 2);
      assert.equal((await fetch(`${workUrl}/${seeded.id}`, { method: "DELETE" })).status, 204);

      // Add features to existing project
      await write(featUrl, "POST", { title: "   " }, 400);
      let state = await write(featUrl, "POST", { title: "Master Barang", notes: "CRUD barang", status: "todo" }, 201);
      const f1 = state.features[0].id;
      assert.equal(state.status, "todo");
      assert.equal(state.featureProgress.percent, 0);

      // Manual parent status change is locked with 409 while features exist
      await write(projUrl, "PATCH", { status: "done" }, 409);
      // Same status or assignee-only patch still allowed
      await write(projUrl, "PATCH", { status: "todo" }, 200);
      await write(projUrl, "PATCH", { assigneeIds: [] }, 200);

      state = await write(featUrl, "POST", { title: "Stok Masuk", status: "pending" }, 201);
      const f2 = state.features[1].id;
      assert.equal(state.status, "pending");

      state = await write(featUrl, "POST", { title: "Laporan Lama", status: "canceled" }, 201);
      const f3 = state.features[2].id;
      assert.equal(state.featureProgress.canceled, 1);
      assert.equal(state.featureProgress.activeTotal, 2);

      // Update f1 to done -> partial done with remaining pending -> doing (50%, canceled excluded)
      state = await write(`${featUrl}/${f1}`, "PATCH", { status: "done", title: "Master Barang v2" });
      assert.equal(state.features[0].title, "Master Barang v2");
      assert.equal(state.status, "doing");
      assert.equal(state.featureProgress.percent, 50);

      // Update f2 to done -> all active done (100%, 1 canceled excluded) -> done
      state = await write(`${featUrl}/${f2}`, "PATCH", { status: "done" });
      assert.equal(state.status, "done");
      assert.equal(state.featureProgress.percent, 100);
      assert.equal(state.featureProgress.activeTotal, 2);

      // Update f1 and f2 to canceled -> all canceled -> canceled (0%)
      await write(`${featUrl}/${f1}`, "PATCH", { status: "canceled" });
      state = await write(`${featUrl}/${f2}`, "PATCH", { status: "canceled" });
      assert.equal(state.status, "canceled");
      assert.equal(state.featureProgress.percent, 0);
      assert.equal(state.featureProgress.activeTotal, 0);

      // Timeline recorded every derived parent status transition automatically
      const statusTransitions = state.activity
        .filter((e) => e.kind === "status")
        .map((e) => [e.previousStatus, e.status]);
      assert.deepEqual(statusTransitions, [
        ["todo", "pending"],
        ["pending", "doing"],
        ["doing", "done"],
        ["done", "canceled"],
      ]);

      // Delete all features -> manual status change is unlocked again
      await fetch(`${featUrl}/${f1}`, { method: "DELETE" });
      await fetch(`${featUrl}/${f2}`, { method: "DELETE" });
      const unlockedRes = await fetch(`${featUrl}/${f3}`, { method: "DELETE" });
      assert.equal(unlockedRes.status, 200);
      const unlocked = await unlockedRes.json();
      assert.equal(unlocked.features.length, 0);
      assert.equal(unlocked.featureProgress, null);

      const manuallyMoved = await write(projUrl, "PATCH", { status: "doing" });
      assert.equal(manuallyMoved.status, "doing");
    });

    const db = new DatabaseSync(path, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 6);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_feature").get().total, 0);
    } finally {
      db.close();
    }
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
    rmdirSync(dir);
  }
});

test("manages master clients, assignment on work, rename sync, and delete guard", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-clients-test-"));
  const path = join(dir, "work.sqlite");

  try {
    await t.test("clients CRUD, duplicate 409, work clientId, delete guard 409, /clients page", async (t) => {
      const base = await startServer(path, t);
      const workUrl = `${base}/api/work`;
      const clientsUrl = `${base}/api/clients`;

      // Validation & CRUD
      await write(clientsUrl, "POST", { name: "   " }, 400);
      const acme = await write(clientsUrl, "POST", { name: "PT Acme Nusantara" }, 201);
      const spare = await write(clientsUrl, "POST", { name: "Client Cadangan" }, 201);
      assert.equal(acme.canDelete, true);
      assert.equal(acme.workCount, 0);
      await write(clientsUrl, "POST", { name: "pt acme nusantara" }, 409);

      // Delete unused client succeeds
      assert.equal((await fetch(`${clientsUrl}/${spare.id}`, { method: "DELETE" })).status, 204);

      // Create work with clientId
      const proj = await write(workUrl, "POST", {
        title: "Redesain Website Corporate",
        status: "done",
        clientId: acme.id,
      }, 201);
      assert.equal(proj.clientId, acme.id);
      assert.equal(proj.client.name, "PT Acme Nusantara");

      // PUT without clientId preserves existing client
      const edited = await write(`${workUrl}/${proj.id}`, "PUT", {
        title: "Redesain Website Final",
        notes: "",
        dueDate: null,
        status: "canceled",
      });
      assert.equal(edited.clientId, acme.id);

      // Cannot delete client still used on canceled/done work
      const list1 = await (await fetch(clientsUrl)).json();
      assert.equal(list1[0].workCount, 1);
      assert.equal(list1[0].canDelete, false);
      assert.equal((await fetch(`${clientsUrl}/${acme.id}`, { method: "DELETE" })).status, 409);

      // Rename client immediately reflects on work
      await write(`${clientsUrl}/${acme.id}`, "PUT", { name: "PT Acme Digital" });
      const [afterRename] = await (await fetch(workUrl)).json();
      assert.equal(afterRename.client.name, "PT Acme Digital");

      // Detach client via PATCH -> unlocks deletion
      const detached = await write(`${workUrl}/${proj.id}`, "PATCH", { clientId: null });
      assert.equal(detached.clientId, null);
      assert.equal(detached.client, null);
      assert.equal((await fetch(`${clientsUrl}/${acme.id}`, { method: "DELETE" })).status, 204);

      // Verify /clients responds 200 HTML
      const clientsPage = await fetch(`${base}/clients`);
      assert.equal(clientsPage.status, 200);
    });

    const db = new DatabaseSync(path, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 6);
      assert.equal(db.prepare("SELECT count(*) AS total FROM clients").get().total, 0);
    } finally {
      db.close();
    }
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
    rmdirSync(dir);
  }
});

function createV4Database(path) {
  const db = new DatabaseSync(path);
  try {
    db.exec(`
      CREATE TABLE clients (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      CREATE UNIQUE INDEX clients_name_unique ON clients(lower(name));
      CREATE TABLE users (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      CREATE UNIQUE INDEX users_name_unique ON users(lower(name));
      CREATE TABLE work (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 140),
        notes TEXT NOT NULL CHECK (length(notes) <= 2000),
        status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        due_date TEXT,
        client_id TEXT REFERENCES clients(id) ON DELETE RESTRICT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      CREATE TABLE work_feature (
        id TEXT PRIMARY KEY NOT NULL,
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 140),
        notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
        status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
      CREATE TABLE work_assignee (
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        PRIMARY KEY (work_id, user_id)
      ) STRICT;
      CREATE TABLE work_activity (
        id INTEGER PRIMARY KEY,
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('created', 'status', 'assignees')),
        previous_status TEXT CHECK (previous_status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        status TEXT CHECK (status IN ('todo', 'doing', 'pending', 'done', 'canceled')),
        occurred_at TEXT NOT NULL
      ) STRICT;
      CREATE TABLE work_activity_user (
        activity_id INTEGER NOT NULL REFERENCES work_activity(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        direction TEXT NOT NULL CHECK (direction IN ('previous', 'next')),
        PRIMARY KEY (activity_id, direction, user_id)
      ) STRICT;
      CREATE TRIGGER work_created AFTER INSERT ON work
      BEGIN
        INSERT INTO work_activity (work_id, kind, status, occurred_at)
        VALUES (NEW.id, 'created', NEW.status, NEW.created_at);
      END;
      CREATE TRIGGER work_status_changed AFTER UPDATE OF status ON work
      WHEN OLD.status <> NEW.status
      BEGIN
        INSERT INTO work_activity (work_id, kind, previous_status, status, occurred_at)
        VALUES (NEW.id, 'status', OLD.status, NEW.status, NEW.updated_at);
      END;
      INSERT INTO clients VALUES ('c1', 'PT Demo', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
      INSERT INTO work VALUES (
        'v4-proj', 'Aplikasi Mobile', 'Migrasi v4', 'doing', '2026-12-31', 'c1',
        '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z'
      );
      INSERT INTO work_feature VALUES (
        'v4-feat', 'v4-proj', 'Login biometrik', 'Face ID & fingerprint', 'doing', 0,
        '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z'
      );
      PRAGMA user_version = 4;
    `);
  } finally {
    db.close();
  }
}

async function uploadFile(url, fileName, content, mimeType, expectedStatus = 201) {
  const form = new FormData();
  form.append("file", new File([content], fileName, { type: mimeType }));
  const response = await fetch(url, { method: "POST", body: form });
  assert.equal(response.status, expectedStatus);
  return response.json();
}

test("migrates v4 to v5, validates feature dates, and manages secure feature attachments with disk cleanup", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-v5-test-"));
  const dbPath = join(dir, "work.sqlite");
  const uploadDir = join(dir, "uploads");
  createV4Database(dbPath);

  try {
    await t.test("v4 -> v5 migration, feature dates, attachments upload/preview/download/delete, cascade cleanup", async (t) => {
      const base = await startServer(dbPath, t, uploadDir);
      const workUrl = `${base}/api/work`;

      // v4 data preserved with default null dates and empty attachments
      const [proj] = await (await fetch(workUrl)).json();
      assert.equal(proj.id, "v4-proj");
      assert.equal(proj.client.name, "PT Demo");
      assert.equal(proj.features.length, 1);
      assert.equal(proj.features[0].id, "v4-feat");
      assert.equal(proj.features[0].startDate, null);
      assert.equal(proj.features[0].dueDate, null);
      assert.deepEqual(proj.features[0].attachments, []);

      const featUrl = `${workUrl}/${proj.id}/features`;
      const f1Url = `${featUrl}/v4-feat`;

      // Invalid feature dates rejected
      await write(featUrl, "POST", { title: "Bad range", startDate: "2026-12-20", dueDate: "2026-12-10" }, 400);
      await write(featUrl, "POST", { title: "Bad date", dueDate: "2026-02-31" }, 400);

      // Update v4 feature with valid date range
      let state = await write(f1Url, "PATCH", { startDate: "2026-12-10", dueDate: "2026-12-20" });
      assert.equal(state.features[0].startDate, "2026-12-10");
      assert.equal(state.features[0].dueDate, "2026-12-20");

      // Patching startDate past existing dueDate rejected
      await write(f1Url, "PATCH", { startDate: "2026-12-25" }, 400);

      // Upload attachments to v4-feat
      const attUrl = `${f1Url}/attachments`;
      const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
      state = await uploadFile(attUrl, "mockup layar.png", pngBytes, "image/png", 201);
      const pngAtt = state.features[0].attachments[0];
      assert.equal(pngAtt.originalName, "mockup layar.png");
      assert.equal(pngAtt.mimeType, "image/png");
      assert.equal(pngAtt.sizeBytes, pngBytes.byteLength);

      // Inline preview for raster PNG has safe headers
      const previewRes = await fetch(`${attUrl}/${pngAtt.id}?inline=1`);
      assert.equal(previewRes.status, 200);
      assert.equal(previewRes.headers.get("content-type"), "image/png");
      assert.equal(previewRes.headers.get("x-content-type-options"), "nosniff");
      assert.equal(previewRes.headers.get("content-security-policy"), "sandbox");
      assert.match(previewRes.headers.get("content-disposition") ?? "", /^inline;/);
      assert.deepEqual(Buffer.from(await previewRes.arrayBuffer()), pngBytes);

      // Download mode forces attachment
      const downloadRes = await fetch(`${attUrl}/${pngAtt.id}`);
      assert.equal(downloadRes.status, 200);
      assert.equal(downloadRes.headers.get("content-type"), "application/octet-stream");
      assert.match(downloadRes.headers.get("content-disposition") ?? "", /^attachment;/);

      // SVG forced to attachment even with ?inline=1 (prevents stored XSS)
      const svgContent = "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>";
      state = await uploadFile(attUrl, "diagram.svg", svgContent, "image/svg+xml", 201);
      const svgAtt = state.features[0].attachments[1];
      const svgRes = await fetch(`${attUrl}/${svgAtt.id}?inline=1`);
      assert.equal(svgRes.status, 200);
      assert.equal(svgRes.headers.get("content-type"), "application/octet-stream");
      assert.match(svgRes.headers.get("content-disposition") ?? "", /^attachment;/);

      // Reject dangerous executables & empty file & oversize (> 20 MB)
      await uploadFile(attUrl, "installer.exe", "MZ", "application/octet-stream", 400);
      await uploadFile(attUrl, "script.sh", "#!/bin/sh", "text/x-shellscript", 400);
      await uploadFile(attUrl, "kosong.txt", "", "text/plain", 400);
      const oversize = new Uint8Array(20 * 1024 * 1024 + 1);
      await uploadFile(attUrl, "terlalu-besar.pdf", oversize, "application/pdf", 413);

      assert.equal(readdirSync(uploadDir).length, 2);

      // Deleting one attachment removes physical file from disk
      const delAttRes = await fetch(`${attUrl}/${pngAtt.id}`, { method: "DELETE" });
      assert.equal(delAttRes.status, 200);
      state = await delAttRes.json();
      assert.equal(state.features[0].attachments.length, 1);
      assert.equal(readdirSync(uploadDir).length, 1);

      // Add second feature with attachment, delete feature -> file cleaned up
      state = await write(featUrl, "POST", { title: "Ekspor PDF", startDate: "2026-12-21", dueDate: "2026-12-24", status: "todo" }, 201);
      const f2 = state.features[1];
      await uploadFile(`${featUrl}/${f2.id}/attachments`, "spec.txt", "Spesifikasi ekspor", "text/plain", 201);
      assert.equal(readdirSync(uploadDir).length, 2);

      const delF2Res = await fetch(`${featUrl}/${f2.id}`, { method: "DELETE" });
      assert.equal(delF2Res.status, 200);
      assert.equal(readdirSync(uploadDir).length, 1);

      // Deleting parent work cascades DB rows and removes remaining physical file
      assert.equal((await fetch(`${workUrl}/${proj.id}`, { method: "DELETE" })).status, 204);
      assert.equal(existsSync(uploadDir) ? readdirSync(uploadDir).length : 0, 0);
    });

    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 6);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_feature").get().total, 0);
      assert.equal(db.prepare("SELECT count(*) AS total FROM work_feature_attachment").get().total, 0);
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("supports feature vs revision kinds, parent linking, progress auto-reopen, and SET NULL on parent delete", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ruangkerja-v6-test-"));
  const dbPath = join(dir, "work.sqlite");

  try {
    await t.test("revision CRUD, validation, auto-reopen from done, ON DELETE SET NULL", async (t) => {
      const base = await startServer(dbPath, t);
      const workUrl = `${base}/api/work`;

      const p1 = await write(workUrl, "POST", {
        title: "Website Perusahaan",
        status: "done",
        features: [{ title: "Halaman Beranda", status: "done" }],
      }, 201);
      const p2 = await write(workUrl, "POST", {
        title: "Proyek Lain",
        status: "todo",
        features: [{ title: "Fitur Lain", status: "todo" }],
      }, 201);

      const fMain = p1.features[0];
      assert.equal(fMain.kind, "feature");
      assert.equal(fMain.parentFeatureId, null);
      assert.equal(p1.status, "done");
      assert.equal(p1.featureProgress.percent, 100);
      assert.equal(p1.featureProgress.featureTotal, 1);
      assert.equal(p1.featureProgress.revisionTotal, 0);

      const featUrl = `${workUrl}/${p1.id}/features`;

      // Reject cross-work parent reference
      await write(featUrl, "POST", {
        title: "Revisi salah proyek",
        kind: "revision",
        parentFeatureId: p2.features[0].id,
      }, 400);

      // Add revision linked to fMain on completed project -> auto-reopens parent to doing (50%)
      let state = await write(featUrl, "POST", {
        title: "Perbaiki kontras tombol hero",
        kind: "revision",
        parentFeatureId: fMain.id,
        status: "todo",
      }, 201);
      const r1 = state.features[1];
      assert.equal(r1.kind, "revision");
      assert.equal(r1.parentFeatureId, fMain.id);
      assert.equal(state.status, "doing");
      assert.equal(state.featureProgress.percent, 50);
      assert.equal(state.featureProgress.featureTotal, 1);
      assert.equal(state.featureProgress.revisionTotal, 1);
      assert.equal(state.featureProgress.revisionOpen, 1);

      // Reject revision linking to another revision or to itself
      await write(featUrl, "POST", {
        title: "Sub revisi",
        kind: "revision",
        parentFeatureId: r1.id,
      }, 400);
      await write(`${featUrl}/${r1.id}`, "PATCH", { parentFeatureId: r1.id }, 400);

      // Reject turning a parent feature with linked revisions into a revision (409)
      await write(`${featUrl}/${fMain.id}`, "PATCH", { kind: "revision" }, 409);

      // Mark revision done -> parent returns to done (100%), revisionOpen becomes 0
      state = await write(`${featUrl}/${r1.id}`, "PATCH", { status: "done" });
      assert.equal(state.status, "done");
      assert.equal(state.featureProgress.percent, 100);
      assert.equal(state.featureProgress.revisionOpen, 0);

      // Deleting parent feature sets child revision's parentFeatureId to null (keeps revision!)
      const delRes = await fetch(`${featUrl}/${fMain.id}`, { method: "DELETE" });
      assert.equal(delRes.status, 200);
      state = await delRes.json();
      assert.equal(state.features.length, 1);
      assert.equal(state.features[0].id, r1.id);
      assert.equal(state.features[0].kind, "revision");
      assert.equal(state.features[0].parentFeatureId, null);
    });

    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 6);
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
