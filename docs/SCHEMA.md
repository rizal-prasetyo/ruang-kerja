**Dokumen terkait** · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [PRD](./PRD.md) · [RULES](./RULES.md)

# Skema Ruangkerja

## Database

```mermaid
erDiagram
  WORK ||--o{ WORK_ACTIVITY : mencatat
  WORK {
    text id PK
    text title
    text notes
    text status
    text due_date
    text created_at
    text updated_at
  }
  WORK_ACTIVITY {
    integer id PK
    text work_id FK
    text previous_status
    text status
    text occurred_at
  }
```

Judul 1–140 karakter setelah spasi tepi dihapus. Catatan maksimal 2.000 karakter dengan default string kosong. Status adalah `todo`, `doing`, `pending`, `done`, atau `canceled`. Tenggat memakai tanggal kalender `YYYY-MM-DD` atau `null`. Waktu pembuatan dan pembaruan memakai ISO 8601 UTC. ID pekerjaan dibuat sebagai UUID oleh server.

Aktivitas pembuatan memiliki status awal dan `previous_status` bernilai `null`. Perubahan status menyimpan status sebelum dan sesudah. ID aktivitas menentukan urutan ketika waktu kedua aktivitas sama. Pekerjaan lama memakai tanggal pembuatan sebagai entri awal. Penghapusan pekerjaan turut menghapus aktivitas terkait.

## Kontrak

```ts
type Status = "todo" | "doing" | "pending" | "done" | "canceled";
type WorkInput = { title: string; notes: string; status: Status; dueDate: string | null };
type WorkActivity = { id: number; previousStatus: Status | null; status: Status; at: string };
type Work = WorkInput & { id: string; createdAt: string; updatedAt: string; activity?: WorkActivity[] };
```

## API

| Panggilan | Input | Keberhasilan |
| --- | --- | --- |
| GET /api/work | — | 200 dengan daftar `Work[]` |
| POST /api/work | `WorkInput` | 201 dengan `Work` |
| PUT /api/work/{id} | `WorkInput` | 200 dengan `Work` |
| PATCH /api/work/{id} | `{ status }` | 200 dengan `Work` |
| DELETE /api/work/{id} | — | 204 tanpa body |

Error berbentuk `{ "error": "Pesan yang dapat ditindaklanjuti" }`. Input tidak valid menghasilkan 400, permintaan lintas origin dari browser menghasilkan 403, target yang hilang menghasilkan 404, dan tipe konten selain JSON menghasilkan 415.

Respons API menyertakan larik aktivitas. Snapshot browser dari versi awal dapat belum memiliki kolom tersebut.

## Data contoh

Database baru kosong. [Contoh 15 pekerjaan](./work-examples.json) tersedia untuk pengujian.

