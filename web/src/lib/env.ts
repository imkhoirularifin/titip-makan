import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().default("us-east-1"),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  OPENAI_API_KEY: z.string().optional().default(""),
  OPENAI_MODEL: z.string().default("gpt-5.4-mini"),
  // Unused uploads (abandoned forms) older than this are deleted from MinIO.
  STORAGE_ORPHAN_HOURS: z.coerce.number().min(0).default(24),
  ADMIN_PASSWORD: z.string().min(6, "ADMIN_PASSWORD minimal 6 karakter"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET minimal 32 karakter"),
});

export const env = schema.parse(process.env);
