import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  deriveWorkProgress,
  normalizeAssigneeIds,
  sameIdSet,
  statuses,
  workLimits,
  type ActivityKind,
  type Client,
  type ClientInput,
  type ClientSummary,
  type FeatureKind,
  type Status,
  type User,
  type UserInput,
  type UserSummary,
  type Work,
  type WorkActivity,
  type WorkFeature,
  type WorkFeatureAttachment,
  type WorkFeatureInput,
  type WorkFeaturePatch,
  type WorkInput,
  type WorkPatch,
} from "@/lib/work";
import { removeUploadedFile, removeUploadedFiles } from "@/lib/uploads";
import { RequestError } from "@/lib/work-request";

let connection: DatabaseSync | undefined;

const allowedStatuses = statuses.map((status) => `'${status}'`).join(", ");
const workColumns = "id, title, notes, status, due_date, created_at, updated_at";

type WorkRow = {
  id: string;
  title: string;
  notes: string;
  status: Status;
  dueDate: string | null;
  clientId: string | null;
  createdAt: string;
  updatedAt: string;
};

type ClientRow = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

type UserRow = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

type ActivityRow = {
  id: number;
  workId: string;
  kind: ActivityKind;
  previousStatus: Status | null;
  status: Status | null;
  occurredAt: string;
};

type FeatureRow = {
  id: string;
  workId: string;
  title: string;
  notes: string;
  status: Status;
  kind: FeatureKind;
  parentFeatureId: string | null;
  startDate: string | null;
  dueDate: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type AttachmentRow = {
  id: string;
  featureId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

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

function migrateToV1(db: DatabaseSync) {
  const legacy = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'work'").get();
  if (legacy) db.exec("ALTER TABLE work RENAME TO work_legacy");

  db.exec(`
    CREATE TABLE work (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND ${workLimits.title}),
      notes TEXT NOT NULL CHECK (length(notes) <= ${workLimits.notes}),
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
}

function migrateToV2(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND ${workLimits.userName}),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE UNIQUE INDEX users_name_unique ON users(lower(name));

    CREATE TABLE work_assignee (
      work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      PRIMARY KEY (work_id, user_id)
    ) STRICT;

    CREATE INDEX work_assignee_by_user ON work_assignee(user_id);

    DROP TRIGGER IF EXISTS work_created;
    DROP TRIGGER IF EXISTS work_status_changed;

    ALTER TABLE work_activity RENAME TO work_activity_v1;

    CREATE TABLE work_activity (
      id INTEGER PRIMARY KEY,
      work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('created', 'status', 'assignees')),
      previous_status TEXT CHECK (previous_status IN (${allowedStatuses})),
      status TEXT CHECK (status IN (${allowedStatuses})),
      occurred_at TEXT NOT NULL
    ) STRICT;

    INSERT INTO work_activity (id, work_id, kind, previous_status, status, occurred_at)
    SELECT id, work_id,
      CASE WHEN previous_status IS NULL THEN 'created' ELSE 'status' END,
      previous_status, status, occurred_at
    FROM work_activity_v1;

    DROP TABLE work_activity_v1;

    CREATE INDEX work_activity_by_work ON work_activity(work_id);

    CREATE TABLE work_activity_user (
      activity_id INTEGER NOT NULL REFERENCES work_activity(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      direction TEXT NOT NULL CHECK (direction IN ('previous', 'next')),
      PRIMARY KEY (activity_id, direction, user_id)
    ) STRICT;

    CREATE INDEX work_activity_user_by_user ON work_activity_user(user_id);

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

    PRAGMA user_version = 2;
  `);
}

function migrateToV3(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE work_feature (
      id TEXT PRIMARY KEY NOT NULL,
      work_id TEXT NOT NULL REFERENCES work(id) ON DELETE CASCADE,
      title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND ${workLimits.featureTitle}),
      notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= ${workLimits.featureNotes}),
      status TEXT NOT NULL CHECK (status IN (${allowedStatuses})),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE INDEX work_feature_by_work ON work_feature(work_id, sort_order, created_at, id);

    PRAGMA user_version = 3;
  `);
}

function migrateToV4(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE clients (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND ${workLimits.clientName}),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE UNIQUE INDEX clients_name_unique ON clients(lower(name));

    ALTER TABLE work ADD COLUMN client_id TEXT REFERENCES clients(id) ON DELETE RESTRICT;

    CREATE INDEX work_by_client ON work(client_id);

    PRAGMA user_version = 4;
  `);
}

function migrateToV5(db: DatabaseSync) {
  db.exec(`
    ALTER TABLE work_feature ADD COLUMN start_date TEXT;
    ALTER TABLE work_feature ADD COLUMN due_date TEXT;

    CREATE TABLE work_feature_attachment (
      id TEXT PRIMARY KEY NOT NULL,
      feature_id TEXT NOT NULL REFERENCES work_feature(id) ON DELETE CASCADE,
      original_name TEXT NOT NULL CHECK (length(original_name) BETWEEN 1 AND ${workLimits.attachmentName}),
      stored_name TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0 AND size_bytes <= ${workLimits.attachmentBytes}),
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE INDEX work_feature_attachment_by_feature ON work_feature_attachment(feature_id, created_at, id);

    PRAGMA user_version = 5;
  `);
}

function migrateToV6(db: DatabaseSync) {
  db.exec(`
    ALTER TABLE work_feature ADD COLUMN kind TEXT NOT NULL DEFAULT 'feature' CHECK (kind IN ('feature', 'revision'));
    ALTER TABLE work_feature ADD COLUMN parent_feature_id TEXT REFERENCES work_feature(id) ON DELETE SET NULL;
    CREATE INDEX work_feature_by_parent ON work_feature(parent_feature_id);
    PRAGMA user_version = 6;
  `);
}

function migrate(db: DatabaseSync) {
  transaction(db, () => {
    let version = Number(db.prepare("PRAGMA user_version").get()?.user_version ?? 0);
    if (version === 6) return;
    if (version === 0) {
      migrateToV1(db);
      version = 1;
    }
    if (version === 1) {
      migrateToV2(db);
      version = 2;
    }
    if (version === 2) {
      migrateToV3(db);
      version = 3;
    }
    if (version === 3) {
      migrateToV4(db);
      version = 4;
    }
    if (version === 4) {
      migrateToV5(db);
      version = 5;
    }
    if (version === 5) {
      migrateToV6(db);
      return;
    }
    throw new Error("Unsupported Ruangkerja database version");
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

function assertClientExists(db: DatabaseSync, clientId: string | null) {
  if (!clientId) return;
  const found = db.prepare("SELECT id FROM clients WHERE id = ?").get(clientId);
  if (!found) {
    throw new RequestError("Client yang dipilih sudah tidak tersedia di Master Client.");
  }
}

function assertUsersExist(db: DatabaseSync, ids: string[]) {
  if (!ids.length) return;
  const placeholders = ids.map(() => "?").join(", ");
  const found = db.prepare(`SELECT id FROM users WHERE id IN (${placeholders})`).all(...ids) as Array<{ id: string }>;
  if (found.length !== ids.length) {
    throw new RequestError("Ada penanggung jawab yang sudah tidak tersedia di Master User.");
  }
}

function getWorkAssigneeIds(db: DatabaseSync, workId: string): string[] {
  return (db.prepare("SELECT user_id AS userId FROM work_assignee WHERE work_id = ?").all(workId) as Array<{ userId: string }>)
    .map((row) => row.userId);
}

function setWorkAssignees(db: DatabaseSync, workId: string, ids: string[]) {
  db.prepare("DELETE FROM work_assignee WHERE work_id = ?").run(workId);
  const insert = db.prepare("INSERT INTO work_assignee (work_id, user_id) VALUES (?, ?)");
  for (const userId of ids) insert.run(workId, userId);
}

function insertActivityUsers(db: DatabaseSync, activityId: number, direction: "previous" | "next", ids: string[]) {
  if (!ids.length) return;
  const insert = db.prepare("INSERT INTO work_activity_user (activity_id, user_id, direction) VALUES (?, ?, ?)");
  for (const userId of ids) insert.run(activityId, userId, direction);
}

function hydrateWorkRows(db: DatabaseSync, rows: WorkRow[], singleWorkId?: string): Work[] {
  if (!rows.length) return [];

  const assigneeRows = (singleWorkId
    ? db.prepare(`
        SELECT wa.work_id AS workId, u.id, u.name, u.created_at AS createdAt, u.updated_at AS updatedAt
        FROM work_assignee wa
        JOIN users u ON u.id = wa.user_id
        WHERE wa.work_id = ?
        ORDER BY lower(u.name), u.id
      `).all(singleWorkId)
    : db.prepare(`
        SELECT wa.work_id AS workId, u.id, u.name, u.created_at AS createdAt, u.updated_at AS updatedAt
        FROM work_assignee wa
        JOIN users u ON u.id = wa.user_id
        ORDER BY lower(u.name), u.id
      `).all()) as Array<UserRow & { workId: string }>;

  const activityRows = (singleWorkId
    ? db.prepare(`
        SELECT id, work_id AS workId, kind, previous_status AS previousStatus, status, occurred_at AS occurredAt
        FROM work_activity
        WHERE work_id = ?
        ORDER BY id
      `).all(singleWorkId)
    : db.prepare(`
        SELECT id, work_id AS workId, kind, previous_status AS previousStatus, status, occurred_at AS occurredAt
        FROM work_activity
        ORDER BY id
      `).all()) as ActivityRow[];

  const activityUserRows = (singleWorkId
    ? db.prepare(`
        SELECT wau.activity_id AS activityId, wau.direction, u.id, u.name, u.created_at AS createdAt, u.updated_at AS updatedAt
        FROM work_activity_user wau
        JOIN work_activity wa ON wa.id = wau.activity_id
        JOIN users u ON u.id = wau.user_id
        WHERE wa.work_id = ?
        ORDER BY lower(u.name), u.id
      `).all(singleWorkId)
    : db.prepare(`
        SELECT wau.activity_id AS activityId, wau.direction, u.id, u.name, u.created_at AS createdAt, u.updated_at AS updatedAt
        FROM work_activity_user wau
        JOIN users u ON u.id = wau.user_id
        ORDER BY lower(u.name), u.id
      `).all()) as Array<UserRow & { activityId: number; direction: "previous" | "next" }>;

  const assigneesByWork = new Map<string, User[]>();
  for (const { workId, ...user } of assigneeRows) {
    const list = assigneesByWork.get(workId);
    if (list) list.push(user);
    else assigneesByWork.set(workId, [user]);
  }

  const usersByActivity = new Map<number, { previous: User[]; next: User[] }>();
  for (const { activityId, direction, ...user } of activityUserRows) {
    let bucket = usersByActivity.get(activityId);
    if (!bucket) {
      bucket = { previous: [], next: [] };
      usersByActivity.set(activityId, bucket);
    }
    bucket[direction].push(user);
  }

  const activitiesByWork = new Map<string, WorkActivity[]>();
  for (const row of activityRows) {
    const bucket = usersByActivity.get(row.id);
    const entry: WorkActivity = {
      id: row.id,
      kind: row.kind,
      previousStatus: row.previousStatus,
      status: row.status,
      at: row.occurredAt,
      ...(row.kind === "assignees"
        ? { previousAssignees: bucket?.previous ?? [], assignees: bucket?.next ?? [] }
        : bucket?.next.length
          ? { assignees: bucket.next }
          : {}),
    };
    const list = activitiesByWork.get(row.workId);
    if (list) list.push(entry);
    else activitiesByWork.set(row.workId, [entry]);
  }

  const featureRows = (singleWorkId
    ? db.prepare(`
        SELECT id, work_id AS workId, title, notes, status, kind, parent_feature_id AS parentFeatureId,
          start_date AS startDate, due_date AS dueDate, sort_order AS sortOrder,
          created_at AS createdAt, updated_at AS updatedAt
        FROM work_feature
        WHERE work_id = ?
        ORDER BY sort_order, created_at, id
      `).all(singleWorkId)
    : db.prepare(`
        SELECT id, work_id AS workId, title, notes, status, kind, parent_feature_id AS parentFeatureId,
          start_date AS startDate, due_date AS dueDate, sort_order AS sortOrder,
          created_at AS createdAt, updated_at AS updatedAt
        FROM work_feature
        ORDER BY sort_order, created_at, id
      `).all()) as FeatureRow[];

  const attachmentRows = (singleWorkId
    ? db.prepare(`
        SELECT a.id, a.feature_id AS featureId, a.original_name AS originalName,
          a.mime_type AS mimeType, a.size_bytes AS sizeBytes, a.created_at AS createdAt
        FROM work_feature_attachment a
        JOIN work_feature f ON f.id = a.feature_id
        WHERE f.work_id = ?
        ORDER BY a.created_at, a.id
      `).all(singleWorkId)
    : db.prepare(`
        SELECT id, feature_id AS featureId, original_name AS originalName,
          mime_type AS mimeType, size_bytes AS sizeBytes, created_at AS createdAt
        FROM work_feature_attachment
        ORDER BY created_at, id
      `).all()) as WorkFeatureAttachment[];

  const attachmentsByFeature = new Map<string, WorkFeatureAttachment[]>();
  for (const attachment of attachmentRows) {
    const list = attachmentsByFeature.get(attachment.featureId);
    if (list) list.push(attachment);
    else attachmentsByFeature.set(attachment.featureId, [attachment]);
  }

  const featuresByWork = new Map<string, WorkFeature[]>();
  for (const { workId, ...feature } of featureRows) {
    const hydrated: WorkFeature = {
      ...feature,
      attachments: attachmentsByFeature.get(feature.id) ?? [],
    };
    const list = featuresByWork.get(workId);
    if (list) list.push(hydrated);
    else featuresByWork.set(workId, [hydrated]);
  }

  const clientIds = Array.from(new Set(rows.map((row) => row.clientId).filter((id): id is string => Boolean(id))));
  const clientsById = new Map<string, Client>();
  if (clientIds.length > 0) {
    const placeholders = clientIds.map(() => "?").join(", ");
    const clientRows = db.prepare(`
      SELECT id, name, created_at AS createdAt, updated_at AS updatedAt
      FROM clients WHERE id IN (${placeholders})
    `).all(...clientIds) as ClientRow[];
    for (const client of clientRows) clientsById.set(client.id, client);
  }

  return rows.map((row) => {
    const features = featuresByWork.get(row.id) ?? [];
    return {
      ...row,
      client: row.clientId ? (clientsById.get(row.clientId) ?? null) : null,
      assignees: assigneesByWork.get(row.id) ?? [],
      features,
      featureProgress: deriveWorkProgress(features),
      activity: activitiesByWork.get(row.id) ?? [],
    };
  });
}

function getWorkById(db: DatabaseSync, id: string): Work | undefined {
  const row = db.prepare(`
    SELECT id, title, notes, status, due_date AS dueDate, client_id AS clientId,
      created_at AS createdAt, updated_at AS updatedAt
    FROM work WHERE id = ?
  `).get(id) as WorkRow | undefined;
  return row ? hydrateWorkRows(db, [row], id)[0] : undefined;
}

export function listWork(): Work[] {
  const db = database();
  const rows = db.prepare(`
    SELECT id, title, notes, status, due_date AS dueDate, client_id AS clientId,
      created_at AS createdAt, updated_at AS updatedAt
    FROM work ORDER BY created_at DESC, id DESC
  `).all() as WorkRow[];
  return hydrateWorkRows(db, rows);
}

function syncWorkStatusFromFeatures(db: DatabaseSync, workId: string, now: string) {
  const rows = db.prepare("SELECT status, kind FROM work_feature WHERE work_id = ?").all(workId) as Array<{ status: Status; kind: FeatureKind }>;
  const progress = deriveWorkProgress(rows);
  if (!progress) return;
  db.prepare("UPDATE work SET status = ?, updated_at = ? WHERE id = ?").run(progress.status, now, workId);
}

function assertValidParentFeature(
  db: DatabaseSync,
  workId: string,
  parentFeatureId: string | null,
  selfId?: string,
) {
  if (!parentFeatureId) return;
  if (selfId && parentFeatureId === selfId) {
    throw new RequestError("Revisi tidak dapat merujuk ke dirinya sendiri.");
  }
  const target = db.prepare("SELECT id, work_id AS workId, kind FROM work_feature WHERE id = ?")
    .get(parentFeatureId) as { id: string; workId: string; kind: FeatureKind } | undefined;
  if (!target || target.workId !== workId) {
    throw new RequestError("Fitur asal yang dipilih tidak ditemukan pada pekerjaan ini.");
  }
  if (target.kind !== "feature") {
    throw new RequestError("Revisi hanya dapat ditautkan ke fitur utama, bukan ke sesama revisi.");
  }
}

function insertFeatures(db: DatabaseSync, workId: string, items: WorkFeatureInput[], now: string, startOrder = 0) {
  const insert = db.prepare(`
    INSERT INTO work_feature (id, work_id, title, notes, status, kind, parent_feature_id, start_date, due_date, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  items.forEach((item, index) => {
    const startDate = item.startDate ?? null;
    const dueDate = item.dueDate ?? null;
    if (startDate && dueDate && startDate > dueDate) {
      throw new RequestError("Tanggal mulai fitur tidak boleh lebih besar dari tenggat fitur.");
    }
    const kind: FeatureKind = item.kind ?? "feature";
    const parentFeatureId = kind === "revision" ? (item.parentFeatureId ?? null) : null;
    assertValidParentFeature(db, workId, parentFeatureId);
    insert.run(
      crypto.randomUUID(),
      workId,
      item.title,
      item.notes ?? "",
      item.status ?? "todo",
      kind,
      parentFeatureId,
      startDate,
      dueDate,
      startOrder + index,
      now,
      now,
    );
  });
}

export function addWork(input: WorkInput): Work {
  const db = database();
  const id = crypto.randomUUID();
  const clientId = input.clientId ?? null;
  const assigneeIds = normalizeAssigneeIds(input.assigneeIds ?? []);
  const features = input.features ?? [];
  const initialStatus = deriveWorkProgress(features.map((f) => ({ status: f.status ?? "todo" })))?.status ?? input.status;

  return transaction(db, () => {
    assertClientExists(db, clientId);
    assertUsersExist(db, assigneeIds);
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO work (${workColumns}, client_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.title, input.notes, initialStatus, input.dueDate, now, now, clientId);

    if (features.length > 0) {
      insertFeatures(db, id, features, now, 0);
    }

    if (assigneeIds.length > 0) {
      setWorkAssignees(db, id, assigneeIds);
      const created = db.prepare("SELECT id FROM work_activity WHERE work_id = ? AND kind = 'created' ORDER BY id DESC LIMIT 1")
        .get(id) as { id: number } | undefined;
      if (created) insertActivityUsers(db, created.id, "next", assigneeIds);
    }

    return getWorkById(db, id)!;
  });
}

function applyAssigneeChange(db: DatabaseSync, id: string, nextRaw: string[], now: string) {
  const nextIds = normalizeAssigneeIds(nextRaw);
  assertUsersExist(db, nextIds);
  const previousIds = getWorkAssigneeIds(db, id);
  if (sameIdSet(previousIds, nextIds)) return;

  setWorkAssignees(db, id, nextIds);
  db.prepare("UPDATE work SET updated_at = ? WHERE id = ?").run(now, id);
  const inserted = db.prepare("INSERT INTO work_activity (work_id, kind, occurred_at) VALUES (?, 'assignees', ?)")
    .run(id, now);
  const activityId = Number(inserted.lastInsertRowid);
  insertActivityUsers(db, activityId, "previous", previousIds);
  insertActivityUsers(db, activityId, "next", nextIds);
}

export function editWork(id: string, input: WorkInput): Work | undefined {
  const db = database();
  const filesToRemove: string[] = [];
  const updated = transaction(db, () => {
    const existing = db.prepare("SELECT id, status, client_id AS clientId FROM work WHERE id = ?").get(id) as
      | { id: string; status: Status; clientId: string | null }
      | undefined;
    if (!existing) return undefined;

    const now = new Date().toISOString();
    const nextClientId = input.clientId !== undefined ? input.clientId : existing.clientId;
    assertClientExists(db, nextClientId);

    if (input.features !== undefined) {
      const oldFiles = db.prepare(`
        SELECT a.stored_name AS storedName
        FROM work_feature_attachment a
        JOIN work_feature f ON f.id = a.feature_id
        WHERE f.work_id = ?
      `).all(id) as Array<{ storedName: string }>;
      for (const row of oldFiles) filesToRemove.push(row.storedName);
      db.prepare("DELETE FROM work_feature WHERE work_id = ?").run(id);
      if (input.features.length > 0) insertFeatures(db, id, input.features, now, 0);
    }

    const currentFeatures = db.prepare("SELECT status FROM work_feature WHERE work_id = ?").all(id) as Array<{ status: Status }>;
    const effectiveStatus = deriveWorkProgress(currentFeatures)?.status ?? input.status;

    db.prepare(`
      UPDATE work SET title = ?, notes = ?, status = ?, due_date = ?, client_id = ?, updated_at = ? WHERE id = ?
    `).run(input.title, input.notes, effectiveStatus, input.dueDate, nextClientId, now, id);

    if (input.assigneeIds !== undefined) {
      applyAssigneeChange(db, id, input.assigneeIds, now);
    }

    return getWorkById(db, id);
  });
  if (filesToRemove.length > 0) removeUploadedFiles(filesToRemove);
  return updated;
}

export function patchWork(id: string, patch: WorkPatch): Work | undefined {
  const db = database();
  return transaction(db, () => {
    const existing = db.prepare("SELECT id, status FROM work WHERE id = ?").get(id) as { id: string; status: Status } | undefined;
    if (!existing) return undefined;

    const now = new Date().toISOString();
    if (patch.status !== undefined) {
      const featureCount = Number(
        (db.prepare("SELECT COUNT(*) AS count FROM work_feature WHERE work_id = ?").get(id) as { count: number }).count,
      );
      if (featureCount > 0 && patch.status !== existing.status) {
        throw new RequestError(
          "Status pekerjaan ini disinkronkan otomatis dari daftar fiturnya. Ubah status melalui fitur terkait.",
          409,
        );
      }
      db.prepare("UPDATE work SET status = ?, updated_at = ? WHERE id = ?").run(patch.status, now, id);
    }
    if (patch.clientId !== undefined) {
      assertClientExists(db, patch.clientId);
      db.prepare("UPDATE work SET client_id = ?, updated_at = ? WHERE id = ?").run(patch.clientId, now, id);
    }
    if (patch.assigneeIds !== undefined) {
      applyAssigneeChange(db, id, patch.assigneeIds, now);
    }

    return getWorkById(db, id);
  });
}

export function addFeature(workId: string, input: WorkFeatureInput): Work | undefined {
  const db = database();
  return transaction(db, () => {
    const existing = db.prepare("SELECT id FROM work WHERE id = ?").get(workId);
    if (!existing) return undefined;

    const row = db.prepare("SELECT COALESCE(MAX(sort_order), -1) AS maxOrder FROM work_feature WHERE work_id = ?")
      .get(workId) as { maxOrder: number };
    const now = new Date().toISOString();
    insertFeatures(db, workId, [input], now, Number(row.maxOrder) + 1);
    syncWorkStatusFromFeatures(db, workId, now);
    return getWorkById(db, workId);
  });
}

export function patchFeature(workId: string, featureId: string, patch: WorkFeaturePatch): Work | undefined {
  const db = database();
  return transaction(db, () => {
    const existing = db.prepare(`
      SELECT id, title, notes, status, kind, parent_feature_id AS parentFeatureId,
        start_date AS startDate, due_date AS dueDate
      FROM work_feature WHERE id = ? AND work_id = ?
    `).get(featureId, workId) as
      | {
          id: string;
          title: string;
          notes: string;
          status: Status;
          kind: FeatureKind;
          parentFeatureId: string | null;
          startDate: string | null;
          dueDate: string | null;
        }
      | undefined;
    if (!existing) return undefined;

    const nextStart = patch.startDate !== undefined ? patch.startDate : existing.startDate;
    const nextDue = patch.dueDate !== undefined ? patch.dueDate : existing.dueDate;
    if (nextStart && nextDue && nextStart > nextDue) {
      throw new RequestError("Tanggal mulai fitur tidak boleh lebih besar dari tenggat fitur.");
    }

    const nextKind: FeatureKind = patch.kind !== undefined ? patch.kind : existing.kind;
    if (existing.kind === "feature" && nextKind === "revision") {
      const childCount = Number(
        (db.prepare("SELECT COUNT(*) AS count FROM work_feature WHERE parent_feature_id = ?").get(featureId) as { count: number }).count,
      );
      if (childCount > 0) {
        throw new RequestError(
          "Fitur ini tidak dapat diubah menjadi revisi karena masih dirujuk oleh item revisi lain.",
          409,
        );
      }
    }

    const nextParentFeatureId = nextKind === "revision"
      ? (patch.parentFeatureId !== undefined ? patch.parentFeatureId : existing.parentFeatureId)
      : null;
    assertValidParentFeature(db, workId, nextParentFeatureId, featureId);

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE work_feature
      SET title = ?, notes = ?, status = ?, kind = ?, parent_feature_id = ?, start_date = ?, due_date = ?, updated_at = ?
      WHERE id = ? AND work_id = ?
    `).run(
      patch.title ?? existing.title,
      patch.notes ?? existing.notes,
      patch.status ?? existing.status,
      nextKind,
      nextParentFeatureId,
      nextStart,
      nextDue,
      now,
      featureId,
      workId,
    );
    syncWorkStatusFromFeatures(db, workId, now);
    return getWorkById(db, workId);
  });
}

export function deleteFeature(workId: string, featureId: string): Work | undefined {
  const db = database();
  const filesToRemove: string[] = [];
  const updated = transaction(db, () => {
    const files = db.prepare(`
      SELECT a.stored_name AS storedName
      FROM work_feature_attachment a
      JOIN work_feature f ON f.id = a.feature_id
      WHERE f.id = ? AND f.work_id = ?
    `).all(featureId, workId) as Array<{ storedName: string }>;
    for (const row of files) filesToRemove.push(row.storedName);

    const removed = db.prepare("DELETE FROM work_feature WHERE id = ? AND work_id = ?").run(featureId, workId).changes === 1;
    if (!removed) return undefined;

    const now = new Date().toISOString();
    const remaining = db.prepare("SELECT status FROM work_feature WHERE work_id = ?").all(workId) as Array<{ status: Status }>;
    if (remaining.length > 0) {
      syncWorkStatusFromFeatures(db, workId, now);
    } else {
      db.prepare("UPDATE work SET updated_at = ? WHERE id = ?").run(now, workId);
    }
    return getWorkById(db, workId);
  });
  if (updated && filesToRemove.length > 0) removeUploadedFiles(filesToRemove);
  return updated;
}

export function featureExists(workId: string, featureId: string): boolean {
  const found = database().prepare("SELECT id FROM work_feature WHERE id = ? AND work_id = ?").get(featureId, workId);
  return Boolean(found);
}

export function addFeatureAttachment(
  workId: string,
  featureId: string,
  meta: { originalName: string; storedName: string; mimeType: string; sizeBytes: number },
): Work | undefined {
  const db = database();
  return transaction(db, () => {
    const existing = db.prepare("SELECT id FROM work_feature WHERE id = ? AND work_id = ?").get(featureId, workId);
    if (!existing) return undefined;

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO work_feature_attachment (id, feature_id, original_name, stored_name, mime_type, size_bytes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), featureId, meta.originalName, meta.storedName, meta.mimeType, meta.sizeBytes, now);
    db.prepare("UPDATE work_feature SET updated_at = ? WHERE id = ?").run(now, featureId);
    db.prepare("UPDATE work SET updated_at = ? WHERE id = ?").run(now, workId);
    return getWorkById(db, workId);
  });
}

export function getFeatureAttachment(workId: string, featureId: string, attachmentId: string): AttachmentRow | undefined {
  return database().prepare(`
    SELECT a.id, a.feature_id AS featureId, a.original_name AS originalName, a.stored_name AS storedName,
      a.mime_type AS mimeType, a.size_bytes AS sizeBytes, a.created_at AS createdAt
    FROM work_feature_attachment a
    JOIN work_feature f ON f.id = a.feature_id
    WHERE a.id = ? AND a.feature_id = ? AND f.work_id = ?
  `).get(attachmentId, featureId, workId) as AttachmentRow | undefined;
}

export function deleteFeatureAttachment(workId: string, featureId: string, attachmentId: string): Work | undefined {
  const db = database();
  let storedName: string | undefined;
  const updated = transaction(db, () => {
    const row = db.prepare(`
      SELECT a.stored_name AS storedName
      FROM work_feature_attachment a
      JOIN work_feature f ON f.id = a.feature_id
      WHERE a.id = ? AND a.feature_id = ? AND f.work_id = ?
    `).get(attachmentId, featureId, workId) as { storedName: string } | undefined;
    if (!row) return undefined;

    db.prepare("DELETE FROM work_feature_attachment WHERE id = ? AND feature_id = ?").run(attachmentId, featureId);
    const now = new Date().toISOString();
    db.prepare("UPDATE work_feature SET updated_at = ? WHERE id = ?").run(now, featureId);
    db.prepare("UPDATE work SET updated_at = ? WHERE id = ?").run(now, workId);
    storedName = row.storedName;
    return getWorkById(db, workId);
  });
  if (storedName) removeUploadedFile(storedName);
  return updated;
}

export function deleteWork(id: string): boolean {
  const db = database();
  const filesToRemove: string[] = [];
  const deleted = transaction(db, () => {
    const files = db.prepare(`
      SELECT a.stored_name AS storedName
      FROM work_feature_attachment a
      JOIN work_feature f ON f.id = a.feature_id
      WHERE f.work_id = ?
    `).all(id) as Array<{ storedName: string }>;
    for (const row of files) filesToRemove.push(row.storedName);
    return db.prepare("DELETE FROM work WHERE id = ?").run(id).changes === 1;
  });
  if (deleted && filesToRemove.length > 0) removeUploadedFiles(filesToRemove);
  return deleted;
}

function selectUserSummary(db: DatabaseSync, id?: string): UserSummary[] {
  const sql = `
    SELECT
      u.id,
      u.name,
      u.created_at AS createdAt,
      u.updated_at AS updatedAt,
      (SELECT COUNT(DISTINCT wa.work_id) FROM work_assignee wa WHERE wa.user_id = u.id) AS workCount,
      (SELECT COUNT(DISTINCT wau.activity_id) FROM work_activity_user wau WHERE wau.user_id = u.id) AS historyCount
    FROM users u
    ${id ? "WHERE u.id = ?" : ""}
    ORDER BY lower(u.name), u.id
  `;
  const rows = (id ? db.prepare(sql).all(id) : db.prepare(sql).all()) as Array<
    UserRow & { workCount: number; historyCount: number }
  >;
  return rows.map((row) => ({
    ...row,
    canDelete: row.workCount === 0 && row.historyCount === 0,
  }));
}

export function listUsers(): UserSummary[] {
  return selectUserSummary(database());
}

export function addUser(input: UserInput): UserSummary {
  const db = database();
  const id = crypto.randomUUID();
  return transaction(db, () => {
    const duplicate = db.prepare("SELECT id FROM users WHERE lower(name) = lower(?)").get(input.name);
    if (duplicate) throw new RequestError("Nama user sudah digunakan.", 409);

    const now = new Date().toISOString();
    db.prepare("INSERT INTO users (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)")
      .run(id, input.name, now, now);
    return selectUserSummary(db, id)[0];
  });
}

export function editUser(id: string, input: UserInput): UserSummary | undefined {
  const db = database();
  return transaction(db, () => {
    const existing = db.prepare("SELECT id FROM users WHERE id = ?").get(id);
    if (!existing) return undefined;

    const duplicate = db.prepare("SELECT id FROM users WHERE lower(name) = lower(?) AND id <> ?").get(input.name, id);
    if (duplicate) throw new RequestError("Nama user sudah digunakan.", 409);

    db.prepare("UPDATE users SET name = ?, updated_at = ? WHERE id = ?")
      .run(input.name, new Date().toISOString(), id);
    return selectUserSummary(db, id)[0];
  });
}

export function deleteUser(id: string): boolean {
  const db = database();
  return transaction(db, () => {
    const [summary] = selectUserSummary(db, id);
    if (!summary) return false;
    if (!summary.canDelete) {
      throw new RequestError(
        "User tidak dapat dihapus karena masih terkait dengan pekerjaan atau riwayat aktivitas. Ubah nama user jika perlu.",
        409,
      );
    }
    return db.prepare("DELETE FROM users WHERE id = ?").run(id).changes === 1;
  });
}

function selectClientSummary(db: DatabaseSync, id?: string): ClientSummary[] {
  const sql = `
    SELECT
      c.id,
      c.name,
      c.created_at AS createdAt,
      c.updated_at AS updatedAt,
      (SELECT COUNT(*) FROM work w WHERE w.client_id = c.id) AS workCount
    FROM clients c
    ${id ? "WHERE c.id = ?" : ""}
    ORDER BY lower(c.name), c.id
  `;
  const rows = (id ? db.prepare(sql).all(id) : db.prepare(sql).all()) as Array<
    ClientRow & { workCount: number }
  >;
  return rows.map((row) => ({
    ...row,
    canDelete: row.workCount === 0,
  }));
}

export function listClients(): ClientSummary[] {
  return selectClientSummary(database());
}

export function addClient(input: ClientInput): ClientSummary {
  const db = database();
  const id = crypto.randomUUID();
  return transaction(db, () => {
    const duplicate = db.prepare("SELECT id FROM clients WHERE lower(name) = lower(?)").get(input.name);
    if (duplicate) throw new RequestError("Nama client sudah digunakan.", 409);

    const now = new Date().toISOString();
    db.prepare("INSERT INTO clients (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)")
      .run(id, input.name, now, now);
    return selectClientSummary(db, id)[0];
  });
}

export function editClient(id: string, input: ClientInput): ClientSummary | undefined {
  const db = database();
  return transaction(db, () => {
    const existing = db.prepare("SELECT id FROM clients WHERE id = ?").get(id);
    if (!existing) return undefined;

    const duplicate = db.prepare("SELECT id FROM clients WHERE lower(name) = lower(?) AND id <> ?").get(input.name, id);
    if (duplicate) throw new RequestError("Nama client sudah digunakan.", 409);

    db.prepare("UPDATE clients SET name = ?, updated_at = ? WHERE id = ?")
      .run(input.name, new Date().toISOString(), id);
    return selectClientSummary(db, id)[0];
  });
}

export function deleteClient(id: string): boolean {
  const db = database();
  return transaction(db, () => {
    const [summary] = selectClientSummary(db, id);
    if (!summary) return false;
    if (!summary.canDelete) {
      throw new RequestError(
        "Client tidak dapat dihapus karena masih dipakai oleh pekerjaan. Ubah nama client atau lepaskan dari pekerjaan terlebih dahulu.",
        409,
      );
    }
    return db.prepare("DELETE FROM clients WHERE id = ?").run(id).changes === 1;
  });
}
