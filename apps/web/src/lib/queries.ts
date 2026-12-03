import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type DashboardKandang, type TelurDetail, type SamplingDetail, type SamplingDraft, type SamplingRow, type TelurDraft, type TelurRow, type FlockDetail, type Kandang, type KandangDeleteImpact, type KandangDetail, type KandangListSummary, type PakanDetail, type PakanDraft, type PakanRow, type ListResponse, type Permission, type Role, type RoleListSummary, type Auth, type Strain, type StrainMetric, type TreatmentBulan, type TreatmentMonth, type User, type UserSummary } from "@/lib/api";

/** The logged in account; `null` when logged out. */
export const useAuth = () =>
  useQuery({
    queryKey: ["auth"],
    queryFn: async () => {
      const res = await api.get<Auth>("/auth/me", { validateStatus: (s) => s === 200 || s === 401 });
      return res.status === 200 ? res.data : null;
    },
    retry: false,
  });

export const useUsers = (params: Record<string, string | number>, enabled = true) =>
  useQuery({
    enabled,
    queryKey: ["users", params],
    queryFn: async () => (await api.get<ListResponse<User, UserSummary>>("/users", { params })).data,
    // Keep showing the current rows while the next page or search result loads.
    placeholderData: keepPreviousData,
  });

/** Without params every role is returned. */
export const useRoles = (params: Record<string, string | number> = {}, enabled = true) =>
  useQuery({
    enabled,
    queryKey: ["roles", params],
    queryFn: async () => (await api.get<ListResponse<Role, RoleListSummary>>("/roles", { params })).data,
    placeholderData: keepPreviousData,
  });

export const usePermissions = () =>
  useQuery({
    queryKey: ["permissions"],
    queryFn: async () => (await api.get<Permission[]>("/permissions")).data,
  });

export const useStrains = () =>
  useQuery({
    queryKey: ["strains"],
    queryFn: async () => (await api.get<ListResponse<Strain, { total: number }>>("/master-kandang/strains")).data,
  });

export const useStrainMetrics = (id: number | undefined) =>
  useQuery({
    queryKey: ["strains", id, "metrics"],
    queryFn: async () => (await api.get<StrainMetric[]>(`/master-kandang/strains/${id}/metrics`)).data,
    enabled: id !== undefined,
  });

// Every kandang query starts with "kandang", so one invalidation refreshes list and details.
export const useKandangList = (params: Record<string, string | number>) =>
  useQuery({
    queryKey: ["kandang", "list", params],
    queryFn: async () => (await api.get<ListResponse<Kandang, KandangListSummary>>("/master-kandang/kandang", { params })).data,
    placeholderData: keepPreviousData,
  });

export const useKandang = (id: number) =>
  useQuery({
    queryKey: ["kandang", id],
    queryFn: async () => (await api.get<KandangDetail>(`/master-kandang/kandang/${id}`)).data,
  });

// Outside the "kandang" key so a deleted kandang is not refetched, and never cached: the counts must be current.
export const useKandangDeleteImpact = (id: number) =>
  useQuery({
    queryKey: ["kandang-delete-impact", id],
    queryFn: async () => (await api.get<KandangDeleteImpact>(`/master-kandang/kandang/${id}/delete-impact`)).data,
    gcTime: 0,
  });

export const useFlock = (kandangId: number, flockId: number) =>
  useQuery({
    queryKey: ["kandang", kandangId, "flock", flockId],
    queryFn: async () => (await api.get<FlockDetail>(`/master-kandang/kandang/${kandangId}/flocks/${flockId}`)).data,
  });

/** List of a master data resource, e.g. `jenis-pakan`. */
export const useMasterList = <TItem, TSummary = { total: number }>(
  resource: string,
  params: Record<string, string | number>,
) =>
  useQuery({
    queryKey: [resource, params],
    queryFn: async () => (await api.get<ListResponse<TItem, TSummary>>(`/master-kandang/${resource}`, { params })).data,
    placeholderData: keepPreviousData,
  });

// Every treatment query starts with "treatment", so one invalidation refreshes list and calendar.
export const useTreatmentList = (params: Record<string, string | number>) =>
  useQuery({
    queryKey: ["treatment", "list", params],
    queryFn: async () => (await api.get<ListResponse<TreatmentBulan, { total: number }>>("/treatments", { params })).data,
    placeholderData: keepPreviousData,
  });

export const useTreatmentMonth = (kandangId: number, bulan: string) =>
  useQuery({
    queryKey: ["treatment", kandangId, bulan],
    queryFn: async () => (await api.get<TreatmentMonth>(`/treatments/calendar/${kandangId}/${bulan}`)).data,
  });

// Every feeding query starts with "pakan", so one invalidation refreshes list and forms.
export const usePakanList = (params: Record<string, string | number>) =>
  useQuery({
    queryKey: ["pakan", "list", params],
    queryFn: async () => (await api.get<ListResponse<PakanRow, { total: number }>>("/pemberian-pakan", { params })).data,
    placeholderData: keepPreviousData,
  });

export const usePakan = (id: number | undefined) =>
  useQuery({
    queryKey: ["pakan", id],
    queryFn: async () => (await api.get<PakanDetail>(`/pemberian-pakan/${id}`)).data,
    enabled: id !== undefined,
    // A background refetch must not replace what the user is typing.
    refetchOnWindowFocus: false,
  });

export const usePakanDraft = (kandangId: number | undefined, tanggal: string) =>
  useQuery({
    queryKey: ["pakan", "draft", kandangId, tanggal],
    queryFn: async () => (await api.get<PakanDraft>("/pemberian-pakan/draft", { params: { kandangId, tanggal } })).data,
    enabled: kandangId !== undefined && tanggal !== "",
  });

// Every egg query starts with "telur", so one invalidation refreshes list and form.
export const useTelurList = (params: Record<string, string | number>) =>
  useQuery({
    queryKey: ["telur", "list", params],
    queryFn: async () => (await api.get<ListResponse<TelurRow, { total: number }>>("/produksi-telur", { params })).data,
    placeholderData: keepPreviousData,
  });

export const useTelur = (id: number | undefined) =>
  useQuery({
    queryKey: ["telur", id],
    queryFn: async () => (await api.get<TelurDetail>(`/produksi-telur/${id}`)).data,
    enabled: id !== undefined,
    // A background refetch must not replace what the user is typing.
    refetchOnWindowFocus: false,
  });

export const useTelurDraft = (kandangId: number | undefined, tanggal: string) =>
  useQuery({
    queryKey: ["telur", "draft", kandangId, tanggal],
    queryFn: async () => (await api.get<TelurDraft>("/produksi-telur/draft", { params: { kandangId, tanggal } })).data,
    enabled: kandangId !== undefined && tanggal !== "",
  });

export const useSamplingList = (params: Record<string, string | number>) =>
  useQuery({
    queryKey: ["sampling", "list", params],
    queryFn: async () => (await api.get<ListResponse<SamplingRow, { total: number }>>("/sampling-bobot-ayam", { params })).data,
    placeholderData: keepPreviousData,
  });

export const useSampling = (id: number | undefined) =>
  useQuery({
    queryKey: ["sampling", id],
    queryFn: async () => (await api.get<SamplingDetail>(`/sampling-bobot-ayam/${id}`)).data,
    enabled: id !== undefined,
    // A background refetch must not replace what the user is typing.
    refetchOnWindowFocus: false,
  });

export const useSamplingDraft = (kandangId: number | undefined, tanggal: string) =>
  useQuery({
    queryKey: ["sampling", "draft", kandangId, tanggal],
    queryFn: async () => (await api.get<SamplingDraft>("/sampling-bobot-ayam/draft", { params: { kandangId, tanggal } })).data,
    enabled: kandangId !== undefined && tanggal !== "",
  });

export const useDashboardKandang = (params: { kandangId?: number; dateStart?: string; dateEnd?: string }) =>
  useQuery({
    enabled: params.kandangId !== undefined,
    queryKey: ["dashboard-kandang", params],
    queryFn: async () => (await api.get<DashboardKandang>("/dashboard/kandang", { params })).data,
    placeholderData: keepPreviousData,
  });
