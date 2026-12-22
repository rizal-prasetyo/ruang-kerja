import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { statuses, type Status, type Work, type WorkActivity, type WorkInput } from "@/lib/work";

let connection: DatabaseSync | undefined;

const allowedStatuses = statuses.map((status) => `'${status}'`).join(", ");
const workColumns = "id, title, notes, status, due_date, created_at, updated_at";
const selectWork = `
  SELECT id, title, notes, status, due_date AS dueDate,
    created_at AS createdAt, updated_at AS updatedAt,
    (SELECT json_group_array(json_object(
      'id', id, 'previousStatus', previous_status, 'status', status, 'at', occurred_at
    ) ORDER BY id) FROM work_activity WHERE work_id = work.id) AS activity
  FROM work
`;

function transaction<T>(db: DatabaseSync, run: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = run();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function migrate(db: DatabaseSync) {
  transaction(db, () => {
    const version = db.prepare("PRAGMA user_version").get()?.user_version;
    if (version === 1) return;
    if (version !== 0) throw new Error("Unsupported Ruangkerja database version");

    const legacy = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'work'").get();
    if (legacy) db.exec("ALTER TABLE work RENAME TO work_legacy");

    db.exec(`
      CREATE TABLE work (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 140),
        notes TEXT NOT NULL CHECK (length(notes) <= 2000),
        status TEXT NOT NULL CHECK (status IN (${allowedStatuses})),
        due_date TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;
    `);

    if (legacy) {
      db.exec(`
        INSERT INTO work (${workColumns}) SELECT ${workColumns} FROM work_legacy;
        DROP TABLE work_legacy;
      `);
    }

    db.exec(`
      CREATE TABLE work_activity (
        id INTEGER PRIMARY KEY,
        work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
        previous_status TEXT CHECK (previous_status IN (${allowedStatuses})),
        status TEXT NOT NULL CHECK (status IN (${allowedStatuses})),
        occurred_at TEXT NOT NULL
      ) STRICT;

      CREATE INDEX work_activity_by_work ON work_activity(work_id);

      CREATE TRIGGER work_created AFTER INSERT ON work
      BEGIN
        INSERT INTO work_activity (work_id, status, occurred_at)
        VALUES (NEW.id, NEW.status, NEW.created_at);
      END;

      CREATE TRIGGER work_status_changed AFTER UPDATE OF status ON work
      WHEN OLD.status <> NEW.status
      BEGIN
        INSERT INTO work_activity (work_id, previous_status, status, occurred_at)
        VALUES (NEW.id, OLD.status, NEW.status, NEW.updated_at);
      END;

      PRAGMA user_version = 1;
    `);
  });
}

function database() {
  if (connection) return connection;
  const path = resolve(/* turbopackIgnore: true */ process.env.WORKLIST_DB_PATH ?? "data/ruangkerja.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);

  try {
    db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    migrate(db);
  } catch (error) {
    db.close();
    throw error;
  }

  connection = db;
  return db;
}

function decodeWork(row: unknown): Work {
  const { activity, ...work } = row as Omit<Work, "activity"> & { activity: string };
  return { ...work, activity: JSON.parse(activity) as WorkActivity[] };
}

function writeWork(id: string, write: (db: DatabaseSync) => void) {
  const db = database();
  return transaction(db, () => {
    write(db);
    const row = db.prepare(`${selectWork} WHERE id = ?`).get(id);
    return row && decodeWork(row);
  });
}

export function listWork() {
  return database().prepare(`${selectWork} ORDER BY created_at DESC, id DESC`).all().map(decodeWork);
}

export function addWork(input: WorkInput) {
  const id = crypto.randomUUID();
  return writeWork(id, (db) => {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO work (${workColumns}) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.title, input.notes, input.status, input.dueDate, now, now);
  });
}

export function editWork(id: string, input: WorkInput) {
  return writeWork(id, (db) => {
    db.prepare(`
      UPDATE work SET title = ?, notes = ?, status = ?, due_date = ?, updated_at = ? WHERE id = ?
    `).run(input.title, input.notes, input.status, input.dueDate, new Date().toISOString(), id);
  });
}

export function changeStatus(id: string, status: Status) {
  return writeWork(id, (db) => {
    db.prepare("UPDATE work SET status = ?, updated_at = ? WHERE id = ?")
      .run(status, new Date().toISOString(), id);
  });
}

export function deleteWork(id: string) {
  return database().prepare("DELETE FROM work WHERE id = ?").run(id).changes === 1;
}

