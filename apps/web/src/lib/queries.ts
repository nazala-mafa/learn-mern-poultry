import { useQuery } from "@tanstack/react-query";
import { api, type ListResponse, type Role, type User, type UserSummary } from "@/lib/api";

export const useHealth = () =>
  useQuery({
    queryKey: ["health"],
    queryFn: async () => (await api.get<{ status: string; db: string }>("/health")).data,
  });

export const useUsers = () =>
  useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api.get<ListResponse<User, UserSummary>>("/users")).data,
  });

export const useRoles = () =>
  useQuery({
    queryKey: ["roles"],
    queryFn: async () => (await api.get<Role[]>("/roles")).data,
  });
