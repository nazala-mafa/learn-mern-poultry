import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type ListResponse, type Permission, type Role, type RoleListSummary, type User, type UserSummary } from "@/lib/api";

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

/** Without params every role is returned. */
export const useRoles = (params: Record<string, string | number> = {}) =>
  useQuery({
    queryKey: ["roles", params],
    queryFn: async () => (await api.get<ListResponse<Role, RoleListSummary>>("/roles", { params })).data,
    placeholderData: keepPreviousData,
  });

export const usePermissions = () =>
  useQuery({
    queryKey: ["permissions"],
    queryFn: async () => (await api.get<Permission[]>("/permissions")).data,
  });
