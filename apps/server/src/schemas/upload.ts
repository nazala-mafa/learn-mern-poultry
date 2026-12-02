import { z } from "zod";

export const uploadSchema = z
  .object({
    uri: z.string().meta({ example: "/api/uploads/1764606000000-3f9a1c.png" }),
    filename: z.string().meta({ example: "1764606000000-3f9a1c.png" }),
    originalName: z.string().meta({ example: "avatar.png" }),
    mimetype: z.string().meta({ example: "image/png" }),
    size: z.int().meta({ example: 20480 }),
  })
  .meta({ id: "Upload" });
