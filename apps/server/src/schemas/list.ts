import { z } from "zod";

/** Query params shared by every list endpoint. Without `page`/`perPage` the whole list is returned. */
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().meta({ example: 1 }),
  perPage: z.coerce.number().int().positive().max(100).optional().meta({ example: 10 }),
  search: z.string().trim().max(100).optional().meta({ example: "budi" }),
  order: z.enum(["asc", "desc"]).default("asc").meta({ description: "Direction of `sort`" }),
});

export const listMetaSchema = z
  .object({
    page: z.int().meta({ example: 1 }),
    perPage: z.int().meta({ example: 10 }),
    total: z.int().meta({ example: 42, description: "Items across all pages" }),
    totalPages: z.int().meta({ example: 5 }),
  })
  .meta({ id: "ListMeta" });

/** Response shape of every list endpoint. */
export const listResponseSchema = <T extends z.ZodType, S extends z.ZodType>(item: T, summary: S) =>
  z.object({ data: z.array(item), meta: listMetaSchema, summary });

export type ListQuery = Pick<z.infer<typeof listQuerySchema>, "page" | "perPage">;
export type ListMeta = z.infer<typeof listMetaSchema>;
