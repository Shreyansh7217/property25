import { z } from "zod";

/**
 * Server-side Environment Configuration Schema (MongoDB Atlas + Mongoose)
 * Validates environment variables without fabricating missing credentials.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_ENV: z.string().min(1).default("development"),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("property25"),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url()
    .default("http://localhost:3000"),
  MONGODB_URI: z.string().min(1).optional(),
  MONGODB_DB_NAME: z.string().min(1).default("landspacefinder"),
  DATABASE_URL: z.string().min(1).optional(),
  ALLOW_DEV_SEED: z
    .enum(["true", "false"])
    .optional()
    .default("false"),
  AUTH_SECRET: z.string().optional(),
  SESSION_COOKIE_NAME: z.string().min(1).default("bhumisetu_session"),
});

export type EnvConfig = z.infer<typeof envSchema>;

export interface EnvironmentValidationResult {
  isValid: boolean;
  config: EnvConfig;
  missingRequiredForDatabase: string[];
  missingForAuth: string[];
  issues: string[];
}

export function validateEnvironment(
  rawEnv: NodeJS.ProcessEnv = process.env
): EnvironmentValidationResult {
  const parsed = envSchema.safeParse(rawEnv);

  const hasMongoOrDbUri = Boolean(
    (rawEnv.MONGODB_URI && rawEnv.MONGODB_URI.trim() !== "") ||
      (rawEnv.DATABASE_URL && rawEnv.DATABASE_URL.trim() !== "")
  );

  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (issue) => `${issue.path.join(".")}: ${issue.message}`
    );
    return {
      isValid: false,
      config: {
        NODE_ENV: "development",
        APP_ENV: "development",
        NEXT_PUBLIC_APP_NAME: "property25",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        MONGODB_DB_NAME: "landspacefinder",
        ALLOW_DEV_SEED: "false",
        SESSION_COOKIE_NAME: "bhumisetu_session",
      },
      missingRequiredForDatabase: hasMongoOrDbUri ? [] : ["MONGODB_URI"],
      missingForAuth:
        rawEnv.AUTH_SECRET && Buffer.byteLength(rawEnv.AUTH_SECRET.trim()) >= 32
          ? []
          : ["AUTH_SECRET (at least 32 bytes)"],
      issues,
    };
  }

  const missingRequiredForDatabase: string[] = [];
  if (!hasMongoOrDbUri) {
    missingRequiredForDatabase.push("MONGODB_URI");
  }

  const missingForAuth: string[] = [];
  if (
    !parsed.data.AUTH_SECRET ||
    Buffer.byteLength(parsed.data.AUTH_SECRET.trim()) < 32
  ) {
    missingForAuth.push("AUTH_SECRET (at least 32 bytes)");
  }

  return {
    isValid: true,
    config: parsed.data,
    missingRequiredForDatabase,
    missingForAuth,
    issues: [],
  };
}
