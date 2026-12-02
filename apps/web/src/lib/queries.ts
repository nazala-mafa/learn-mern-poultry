import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type ListResponse, type Role, type User, type UserSummary } from "@/lib/api";

export const useHealth = () =>
  useQuery({
    queryKey: ["health"],
    queryFn: async () => (await api.get<{ status: string; db: string }>("/health")).data,
  });

export const useUsers = (params: Record<string, string | number>) =>
  useQuery({
    queryKey: ["users", params],
    queryFn: async () => (await api.get<ListResponse<User, UserSummary>>("/users", { params })).data,
    // Keep showing the current rows while the next page or search result loads.
    placeholderData: keepPreviousData,
  });

export const useRoles = () =>
  useQuery({
    queryKey: ["roles"],
    queryFn: async () => (await api.get<Role[]>("/roles")).data,
  });
