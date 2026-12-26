**Dokumen terkait** · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [PRD](./PRD.md) · [RULES](./RULES.md)

# Skema Ruangkerja

## Database

```mermaid
erDiagram
  CLIENTS ||--o{ WORK : menaungi
  WORK ||--o{ WORK_FEATURE : memiliki
  WORK_FEATURE ||--o{ WORK_FEATURE_ATTACHMENT : melampirkan
  WORK ||--o{ WORK_ACTIVITY : mencatat
  WORK ||--o{ WORK_ASSIGNEE : ditugaskan
  USERS ||--o{ WORK_ASSIGNEE : menangani
  WORK_ACTIVITY ||--o{ WORK_ACTIVITY_USER : merekam
  USERS ||--o{ WORK_ACTIVITY_USER : tercatat
  USERS {
    text id PK
    text name UK
    text created_at
    text updated_at
  }
  CLIENTS {
    text id PK
    text name UK
    text created_at
    text updated_at
  }
  WORK {
    text id PK
    text client_id FK
    text title
    text notes
    text status
    text due_date
    text created_at
    text updated_at
  }
  WORK_FEATURE {
    text id PK
    text work_id FK
    text title
    text notes
    text status
    text kind
    text parent_feature_id FK
    text start_date
    text due_date
    integer sort_order
    text created_at
    text updated_at
  }
  WORK_FEATURE_ATTACHMENT {
    text id PK
    text feature_id FK
    text original_name
    text stored_name UK
    text mime_type
    integer size_bytes
    text created_at
  }
  WORK_ASSIGNEE {
    text work_id PK, FK
    text user_id PK, FK
  }
  WORK_ACTIVITY {
    integer id PK
    text work_id FK
    text kind
    text previous_status
    text status
    text occurred_at
  }
  WORK_ACTIVITY_USER {
    integer activity_id PK, FK
    text user_id PK, FK
    text direction PK
  }
```

Judul 1–140 karakter setelah spasi tepi dihapus. Catatan maksimal 2.000 karakter dengan default string kosong. Status adalah `todo`, `doing`, `pending`, `done`, atau `canceled`. Tenggat memakai tanggal kalender `YYYY-MM-DD` atau `null`. Nama user 1–80 karakter setelah spasi tepi dihapus dan unik secara case-insensitive (`lower(name)`). Waktu pembuatan dan pembaruan memakai ISO 8601 UTC. ID pekerjaan dan user dibuat sebagai UUID oleh server.

`work_activity.kind` bernilai `created`, `status`, atau `assignees`. Aktivitas `created` menyimpan status awal (`previous_status = null`) dan penanggung jawab awal di `work_activity_user` dengan `direction = 'next'`. Aktivitas `status` menyimpan status sebelum dan sesudah. Aktivitas `assignees` memiliki status `null` dan menyimpan daftar penanggung jawab sebelum (`direction = 'previous'`) serta sesudah (`direction = 'next'`). ID aktivitas menentukan urutan ketika waktu dua aktivitas sama. Pekerjaan lama dari v0 memakai tanggal pembuatan sebagai entri awal. Penghapusan pekerjaan turut menghapus relasi penanggung jawab dan aktivitas terkait. Penghapusan user ditolak (`ON DELETE RESTRICT`) selama user masih terhubung pada `work_assignee` atau `work_activity_user`.

## Kontrak

```ts
type Status = "todo" | "doing" | "pending" | "done" | "canceled";
type ActivityKind = "created" | "status" | "assignees";
type User = { id: string; name: string; createdAt: string; updatedAt: string };
type UserInput = { name: string };
type UserSummary = User & { workCount: number; historyCount: number; canDelete: boolean };
type Client = { id: string; name: string; createdAt: string; updatedAt: string };
type ClientInput = { name: string };
type ClientSummary = Client & { workCount: number; canDelete: boolean };
type FeatureKind = "feature" | "revision";
type WorkFeatureInput = {
  title: string;
  notes?: string;
  status?: Status;
  kind?: FeatureKind;
  parentFeatureId?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
};
type WorkFeaturePatch = {
  title?: string;
  notes?: string;
  status?: Status;
  kind?: FeatureKind;
  parentFeatureId?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
};
type WorkFeatureAttachment = {
  id: string;
  featureId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};
type WorkFeature = {
  id: string;
  title: string;
  notes: string;
  status: Status;
  kind: FeatureKind;
  parentFeatureId: string | null;
  startDate: string | null;
  dueDate: string | null;
  attachments: WorkFeatureAttachment[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};
type FeatureProgress = {
  total: number;
  activeTotal: number;
  done: number;
  doing: number;
  pending: number;
  todo: number;
  canceled: number;
  featureTotal: number;
  revisionTotal: number;
  revisionOpen: number;
  percent: number;
  status: Status;
};
type WorkInput = {
  title: string;
  notes: string;
  status: Status;
  dueDate: string | null;
  clientId?: string | null;
  assigneeIds?: string[];
  features?: WorkFeatureInput[];
};
type WorkPatch = {
  status?: Status;
  clientId?: string | null;
  assigneeIds?: string[];
};
type WorkActivity = {
  id: number;
  kind: ActivityKind;
  previousStatus: Status | null;
  status: Status | null;
  previousAssignees?: User[];
  assignees?: User[];
  at: string;
};
type Work = WorkInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
  client?: Client | null;
  assignees?: User[];
  features?: WorkFeature[];
  featureProgress?: FeatureProgress | null;
  activity?: WorkActivity[];
};
```

## API

| Panggilan | Input | Keberhasilan |
| --- | --- | --- |
| GET /api/work | — | 200 dengan daftar `Work[]` |
| POST /api/work | `WorkInput` | 201 dengan `Work` |
| PUT /api/work/{id} | `WorkInput` | 200 dengan `Work` |
| PATCH /api/work/{id} | `{ status?, clientId?, assigneeIds? }` | 200 dengan `Work` |
| DELETE /api/work/{id} | — | 204 tanpa body |
| POST /api/work/{id}/features | `WorkFeatureInput` | 201 dengan `Work` induk terbaru |
| PATCH /api/work/{id}/features/{featureId} | `WorkFeaturePatch` | 200 dengan `Work` induk terbaru |
| DELETE /api/work/{id}/features/{featureId} | — | 200 dengan `Work` induk terbaru |
| POST /api/work/{id}/features/{featureId}/attachments | `multipart/form-data` (`file` <= 20 MB) | 201 dengan `Work` induk terbaru |
| GET /api/work/{id}/features/{featureId}/attachments/{attachmentId} | Query opsional `inline=1` untuk pratinjau aman | 200 stream biner (`nosniff`, `CSP: sandbox`) |
| DELETE /api/work/{id}/features/{featureId}/attachments/{attachmentId} | — | 200 dengan `Work` induk terbaru |
| GET /api/clients | — | 200 dengan daftar `ClientSummary[]` |
| POST /api/clients | `ClientInput` | 201 dengan `ClientSummary` |
| PUT /api/clients/{id} | `ClientInput` | 200 dengan `ClientSummary` |
| DELETE /api/clients/{id} | — | 204 tanpa body |
| GET /api/users | — | 200 dengan daftar `UserSummary[]` |
| POST /api/users | `UserInput` | 201 dengan `UserSummary` |
| PUT /api/users/{id} | `UserInput` | 200 dengan `UserSummary` |
| DELETE /api/users/{id} | — | 204 tanpa body |

Error berbentuk `{ "error": "Pesan yang dapat ditindaklanjuti" }`. Input tidak valid menghasilkan 400, permintaan lintas origin dari browser menghasilkan 403, target yang hilang menghasilkan 404, duplikasi nama user, penghapusan user yang masih terkait pekerjaan/riwayat, atau perubahan manual status pekerjaan yang memiliki fitur menghasilkan 409, dan tipe konten selain JSON menghasilkan 415.

Respons API menyertakan larik `assignees`, `features`, `featureProgress`, dan `activity`. Jika `assigneeIds` tidak dikirim pada `PUT /api/work/{id}`, penanggung jawab yang sudah ada dipertahankan. Jika pekerjaan memiliki fitur, status pekerjaan induk selalu diturunkan ulang dari fitur-fiturnya pada server. Pemindahan kartu antar kolom Kanban memakai `PATCH /api/work/{id}` dengan payload `{ status }` tanpa memerlukan kolom posisi tambahan di database; urutan kartu di dalam kolom mengikuti `createdAt` atau `dueDate`. Snapshot browser dari versi awal dapat belum memiliki kolom tersebut.

## Data contoh

Database baru kosong. [Contoh 15 pekerjaan](./work-examples.json) tersedia untuk pengujian.

