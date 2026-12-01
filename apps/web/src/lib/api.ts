import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/api",
  withCredentials: true,
});

export type User = {
  id: number;
  email: string;
  name: string | null;
  createdAt: string;
  updatedAt: string;
};
