# Konvensi API

## Response list

Setiap endpoint list (index) mengembalikan bentuk berikut:

```json
{
  "data": [],
  "meta": { "page": 1, "perPage": 10, "total": 42, "totalPages": 5 },
  "summary": {}
}
```

| Field | Isi |
| --- | --- |
| `data` | Item pada halaman yang diminta |
| `meta.page` | Nomor halaman, mulai dari 1 |
| `meta.perPage` | Jumlah item per halaman. Tanpa pagination, sama dengan `total` |
| `meta.total` | Jumlah item di semua halaman yang cocok dengan search dan filter |
| `meta.totalPages` | Jumlah halaman, `0` jika data kosong |
| `summary` | Ringkasan khusus resource, dihitung dari seluruh data, bukan hanya halaman ini |

### Query

| Param | Ketentuan |
| --- | --- |
| `page` | Opsional, minimal 1 |
| `perPage` | Opsional, 1 sampai 100. Default 10 jika hanya `page` yang dikirim |
| `search` | Opsional, maksimal 100 karakter |
| `sort` | Opsional, nama field yang diizinkan resource tersebut |
| `order` | `asc` (default) atau `desc` |
| filter resource | Opsional, misalnya `role` pada users |

Jika `page` dan `perPage` tidak dikirim, semua data dikembalikan.

## Menambah endpoint list

1. Buat schema summary resource di `apps/server/src/schemas/`.
2. Di route, buat query schema dari `listQuerySchema.extend(...)`, lalu pakai `toPageArgs`, dan `toListResponse` (`apps/server/src/lib/list.ts`).
3. Daftarkan di `apps/server/src/docs/openapi.ts` dengan `listResponseSchema(item, summary)`.
4. Di web, pakai tipe `ListResponse<TItem, TSummary>`, `useTableQuery` (state tabel di URL), dan `DataTable`.

Contoh: `GET /api/users` (data dari database) dan `GET /api/roles` (data statis, diproses di memori).
