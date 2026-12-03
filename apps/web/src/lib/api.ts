import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/api",
  withCredentials: true,
});

export type RoleSummary = {
  id: number;
  code: string;
  name: string;
};

export type Role = RoleSummary & {
  description: string | null;
  permissions: string[];
};

export type Permission = {
  id: number;
  code: string;
  name: string;
  group: string;
  description: string | null;
};

export type User = {
  id: number;
  email: string;
  name: string | null;
  avatarUri: string | null;
  roles: RoleSummary[];
  createdAt: string;
  updatedAt: string;
};

export type Auth = {
  user: User;
  permissions: string[];
  /** The real account while impersonating. */
  impersonator: User | null;
};

/** Response shape of list endpoints (see docs/api-conventions.md). */
export type ListResponse<TItem, TSummary> = {
  data: TItem[];
  meta: { page: number; perPage: number; total: number; totalPages: number };
  summary: TSummary;
};

export type UserSummary = {
  total: number;
  withoutRole: number;
  byRole: (RoleSummary & { count: number })[];
};

export type RoleListSummary = {
  total: number;
  totalPermissions: number;
};

export type UploadResult = {
  uri: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
};

/** Upload a single file through the shared POST /uploads endpoint. */
export async function uploadFile(file: File) {
  const form = new FormData();
  form.append("file", file);
  return (await api.post<UploadResult>("/uploads", form)).data;
}

export type Strain = { id: number; name: string };

export type MetricRange = { min: number | null; max: number | null; mean: number | null };

export type StrainMetric = { id: number; age: number } & Record<
  "hdp" | "hhp" | "eggWeight" | "eggMass" | "feedIntake" | "fcr" | "bodyWeight" | "mortality",
  MetricRange
>;

export type Kandang = {
  id: number;
  nama: string;
  strain: Strain;
  users: { id: number; name: string | null; email: string }[];
  kapasitas: number;
};

export type KandangDetail = Kandang & { flocks: { id: number; nama: string }[] };

/** Records removed together with a kandang. */
export type KandangDeleteImpact = Record<
  | "flock" | "pipa" | "anakKandang" | "treatment" | "pemberianPakan" | "produksiTelur"
  | "pengadaan" | "berkas" | "populasi" | "afkir" | "karantina" | "sampling",
  number
>;

export type Pipa = { id: number; nama: string; kapasitas: number };

export type FlockDetail = { id: number; nama: string; kandang: Kandang; pipas: Pipa[] };

export type KandangListSummary = { total: number };

export type Master = { id: number; nama: string; createdAt: string; updatedAt: string };

export type JenisTreatment = Master & { warna: string };

export type CustomerAyamAfkir = Master & {
  telepon: string | null;
  alamat: string | null;
  catatan: string | null;
  aktif: boolean;
};

/** One row of the treatment index: a kandang in a month (`YYYY-MM`). */
export type TreatmentBulan = { kandangId: number; kandang: string; bulan: string; total: number; selesai: number };

export type TreatmentInput = {
  kandangId: number;
  tanggal: string;
  waktu: string;
  jenisId: number;
  metodeId: number;
  merkOvk: string;
  area: string | null;
  dosis: string | null;
  /** Empty means every flock. */
  flockIds: number[];
};

export type Treatment = TreatmentInput & { id: number; jenis: string; jenisWarna: string; metode: string; /** `HH:mm` the task was done, or null. */
  executedAt: string | null };

export type TreatmentMonth = {
  kandang: { id: number; nama: string };
  bulan: string;
  flocks: { id: number; nama: string }[];
  items: Treatment[];
};

/** One row of the feeding table: a kandang on a day. */
export type PakanRow = {
  id: number;
  tanggal: string;
  kandangId: number;
  kandang: string;
  jenisPakan: string;
  pencatat: string | null;
  pelaksana: string | null;
  umurAyam: number;
  jumlahAyam: number;
  pemberianKg: number;
  /** Null until the leftover is recorded, as are the realisation columns. */
  sisaKg: number | null;
  konsumsiKg: number | null;
  perEkorRealisasi: number | null;
  perEkorStandar: number | null;
  perKandangStandarKg: number | null;
};

export type PakanItem = { flockId: number; flock: string; pipaId: number; pipa: string; jumlahAyam: number; perEkor: number };

export type PakanDetail = PakanRow & {
  jenisPakanId: number;
  userCreatorId: number | null;
  userExecutorId: number | null;
  proporsiPagi: number;
  proporsiSore: number;
  waktuPagi: string;
  waktuSore: string;
  catatan: string | null;
  items: PakanItem[];
  sisa: { flockId: number; sisaKg: number }[];
};

export type PakanDraft = { umurAyam: number | null; items: PakanItem[] };

export type TelurJumlah = {
  jumlahBagus: number;
  jumlahPutih: number;
  jumlahReject: number;
  /** kg, as are the other weights. */
  beratBagus: number;
  beratPutih: number;
  beratReject: number;
};

export type TelurRow = TelurJumlah & {
  id: number;
  tanggal: string;
  kandangId: number;
  kandang: string;
  pencatat: string | null;
  umurAyam: number;
  jumlahAyam: number;
  jumlahAyamPengadaan: number;
  totalButir: number;
  totalBerat: number;
  hhp: number | null;
  hdp: number | null;
  fcr: number | null;
  eggWeight: number | null;
  eggMass: number | null;
};

export type TelurItem = TelurJumlah & { flockId: number; flock: string };

export type TelurDetail = TelurRow & { userCreatorId: number | null; items: TelurItem[] };

export type TelurDraft = {
  umurAyam: number | null;
  jumlahAyam: number | null;
  jumlahAyamPengadaan: number | null;
  items: TelurItem[];
};

export type SamplingRow = {
  id: number;
  tanggal: string;
  kandangId: number;
  kandang: string;
  pencatat: string | null;
  umurAyam: number;
  jumlahAyam: number;
  jumlahSampling: number;
  /** kg, as are the other weights. */
  standar: number | null;
  standarMin: number | null;
  standarMax: number | null;
  rataRata: number | null;
  rangeMin: number | null;
  rangeMax: number | null;
  masukRange: number;
  /** Percent. */
  uniformity: number | null;
};

export type SamplingDetail = SamplingRow & { bobot: number[] };

export type SamplingDraft = { umurAyam: number | null; jumlahAyam: number | null };

type KpiMetrics = Record<"hdp" | "hhp" | "eggWeight" | "eggMass" | "fcr" | "feed", number | null>;

export type KandangWeek = KpiMetrics & { umur: number; mulai: string; mati: number; afkir: number; standar: KpiMetrics };

export type DashboardKandang = {
  weeks: KandangWeek[];
  summary: {
    kandang: string;
    ayamAwal: number;
    mati: number;
    afkir: number;
    hidup: number;
    standarMati: number | null;
    standarUmur: number | null;
    dataTerakhir: string | null;
  };
};
