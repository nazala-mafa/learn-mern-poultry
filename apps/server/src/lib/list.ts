import type { ListMeta, ListQuery } from "../schemas/list.js";

const DEFAULT_PER_PAGE = 10;

/** Prisma `skip`/`take` for a list query; empty when the client did not ask for pagination. */
export const toPageArgs = ({ page, perPage }: ListQuery): { skip?: number; take?: number } => {
  if (page === undefined && perPage === undefined) return {};
  const take = perPage ?? DEFAULT_PER_PAGE;
  return { skip: ((page ?? 1) - 1) * take, take };
};

export const toListResponse = <T, S>(data: T[], total: number, query: ListQuery, summary: S) => {
  const perPage = toPageArgs(query).take ?? total;
  const meta: ListMeta = {
    page: query.page ?? 1,
    perPage,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / perPage),
  };
  return { data, meta, summary };
};
