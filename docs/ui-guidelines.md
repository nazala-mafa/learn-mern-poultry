# Panduan UI

Standar tampilan dan perilaku halaman menu di `apps/web`.

## Halaman index menu

Setiap halaman index menu memiliki:

1. **Judul menu**
2. **Deskripsi singkat** tentang menu tersebut
3. **Tombol tambah data**
4. **Datatable**

### Menu view-only

Menu dengan data statis (misalnya Roles) tidak memiliki tombol tambah, edit, dan hapus. Kolom aksinya hanya berisi ikon lihat detail, yang membuka modal.

Data berupa daftar yang panjang (misalnya akses pada role) hanya ditampilkan jumlahnya di datatable; daftarnya ditampilkan di detail data.

## Datatable

| Fitur | Ketentuan |
| --- | --- |
| Filter | Data dapat difilter |
| Search | Data dapat dicari |
| Column order | Urutan kolom dapat diatur |
| Show column options | Kolom yang ditampilkan dapat dipilih |
| Pagination | Data dibagi per halaman |
| Nomor | Setiap item memiliki nomor urut |
| Kolom aksi | Setiap item aksi ditampilkan berupa ikon |
| Freeze kolom | Ada kolom yang tetap di tempat jika tabel terlalu panjang (di-scroll horizontal) |

## Tambah dan edit data

Form tambah dan edit ditampilkan dalam **modal**.

> **TODO:** ketentuan modal belum lengkap.

## Komponen

| Komponen | File | Kegunaan |
| --- | --- | --- |
| `DataTable` | `apps/web/src/components/data-table.tsx` | Datatable dengan semua fitur di atas. Search, filter, sort, dan pagination diproses di server; state-nya disimpan di query URL lewat `useTableQuery` (`apps/web/src/lib/table-query.ts`). |
| `FormModal`, `FormField` | `apps/web/src/components/form-modal.tsx` | Modal form untuk tambah, edit, dan konfirmasi hapus |

Contoh pemakaian ada di `apps/web/src/pages/users.tsx`, dan versi view-only di `apps/web/src/pages/roles.tsx`.

Props penting `DataTable`:

- `columns`: definisi kolom TanStack Table. `meta.label` untuk nama kolom di menu, `meta.filterOptions` (`{ value, label }`) dan `meta.filterKey` untuk filter dropdown.
- `total`, `query`, `onQueryChange`: jumlah data, state dari `useTableQuery`, dan pengubahnya.
- `actions`: tombol ikon per baris.
- `frozenColumns`: id kolom yang di-freeze di kiri. Beri `size` pada kolom tersebut.
