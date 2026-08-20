import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import path from "path";
import { pathToFileURL } from "url";
 
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function cleanEnvValue(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  const hasDoubleQuotes = trimmed.startsWith('"') && trimmed.endsWith('"');
  const hasSingleQuotes = trimmed.startsWith("'") && trimmed.endsWith("'");

  return hasDoubleQuotes || hasSingleQuotes
    ? trimmed.slice(1, -1).trim()
    : trimmed;
}

function firstPresent(names: string[]) {
  for (const name of names) {
    const value = cleanEnvValue(process.env[name]);
    if (value) return { name, value };
  }

  return undefined;
}

function getDatabaseConfig() {
  const pairs = [
    ["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"],
    ["DATABASE_URL", "DATABASE_AUTH_TOKEN"],
    ["LIBSQL_DATABASE_URL", "LIBSQL_AUTH_TOKEN"],
  ] as const;

  for (const [urlName, tokenName] of pairs) {
    const url = cleanEnvValue(process.env[urlName]);
    const token = cleanEnvValue(process.env[tokenName]);
    if (url && token) {
      return { databaseUrl: url, authToken: token };
    }
  }

  return {
    databaseUrl: firstPresent(["TURSO_DATABASE_URL", "DATABASE_URL", "LIBSQL_DATABASE_URL"])?.value,
    authToken: firstPresent(["TURSO_AUTH_TOKEN", "DATABASE_AUTH_TOKEN", "LIBSQL_AUTH_TOKEN"])?.value,
  };
}

function createPrismaClient() {
  const { databaseUrl: configuredDatabaseUrl, authToken } = getDatabaseConfig();
  const rawUrl = configuredDatabaseUrl ?? "file:prisma/dev.db";
  const isVercel = Boolean(process.env.VERCEL ?? process.env.VERCEL_ENV);

  if (isVercel && !configuredDatabaseUrl) {
    throw new Error(
      "Missing database URL in production. Set DATABASE_URL in Vercel, or use TURSO_DATABASE_URL / LIBSQL_DATABASE_URL."
    );
  }

  if (isVercel && rawUrl.startsWith("file:")) {
    throw new Error(
      "Production cannot use a local SQLite file database. Set DATABASE_URL to a hosted database in Vercel."
    );
  }

  let dbUrl = rawUrl;
  if (rawUrl.startsWith("file:")) {
    const filePart = rawUrl.slice(5);
    const absolute = path.isAbsolute(filePart)
      ? filePart
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePart);
    dbUrl = pathToFileURL(absolute).toString();
  }
  const adapter = new PrismaLibSql({
    url: dbUrl,
    ...(authToken ? { authToken } : {}),
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
