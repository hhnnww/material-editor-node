import { z } from "zod";

const serverEnvSchema = z.object({
	DATABASE_URL: z.string().optional(),
	NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

/**
 * 服务端环境变量（经 Zod 校验）
 */
export const serverEnv = serverEnvSchema.parse({
	DATABASE_URL: process.env.DATABASE_URL,
	NODE_ENV: process.env.NODE_ENV,
});
