import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

loadEnvConfig(process.cwd());

function cleanEnvValue(value) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  const hasDoubleQuotes = trimmed.startsWith('"') && trimmed.endsWith('"');
  const hasSingleQuotes = trimmed.startsWith("'") && trimmed.endsWith("'");

  return hasDoubleQuotes || hasSingleQuotes
    ? trimmed.slice(1, -1).trim()
    : trimmed;
}

function isUnauthorizedError(error) {
  return (
    error?.cause?.status === 401 ||
    error?.status === 401 ||
    String(error?.message ?? "").includes("HTTP status 401")
  );
}

function readEnv(name) {
  return cleanEnvValue(process.env[name]);
}

function firstPresent(names) {
  for (const name of names) {
    const value = readEnv(name);
    if (value) return { name, value };
  }

  return undefined;
}

function getDatabaseConfig() {
  const pairs = [
    ["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"],
    ["DATABASE_URL", "DATABASE_AUTH_TOKEN"],
    ["LIBSQL_DATABASE_URL", "LIBSQL_AUTH_TOKEN"],
  ];

  for (const [urlName, tokenName] of pairs) {
    const url = readEnv(urlName);
    const token = readEnv(tokenName);
    if (url && token) {
      return {
        databaseUrl: url,
        databaseUrlSource: urlName,
        authToken: token,
        authTokenSource: tokenName,
      };
    }
  }

  const url = firstPresent(["TURSO_DATABASE_URL", "DATABASE_URL", "LIBSQL_DATABASE_URL"]);
  const token = firstPresent(["TURSO_AUTH_TOKEN", "DATABASE_AUTH_TOKEN", "LIBSQL_AUTH_TOKEN"]);

  return {
    databaseUrl: url?.value,
    databaseUrlSource: url?.name,
    authToken: token?.value,
    authTokenSource: token?.name,
  };
}

const { databaseUrl, databaseUrlSource, authToken, authTokenSource } =
  getDatabaseConfig();

if (!databaseUrl) {
  throw new Error(
    [
      "A database URL is required to apply database migrations.",
      "Set DATABASE_URL in Vercel to your Turso URL, for example:",
      "DATABASE_URL=libsql://your-database.turso.io",
      "TURSO_DATABASE_URL and LIBSQL_DATABASE_URL are also supported aliases.",
    ].join("\n")
  );
}

if (databaseUrl.startsWith("libsql:") && !authToken) {
  throw new Error(
    [
      "A database auth token is required when using a remote libSQL/Turso database.",
      "Set DATABASE_AUTH_TOKEN in Vercel.",
      "TURSO_AUTH_TOKEN and LIBSQL_AUTH_TOKEN are also supported aliases.",
    ].join("\n")
  );
}

console.log(
  `Using database URL from ${databaseUrlSource}${
    authTokenSource ? ` and auth token from ${authTokenSource}` : ""
  }`
);

const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
const client = createClient({
  url: databaseUrl,
  ...(authToken ? { authToken } : {}),
});

try {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS "__app_migrations" (
      "name" TEXT NOT NULL PRIMARY KEY,
      "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const appliedResult = await client.execute(
    'SELECT "name" FROM "__app_migrations"'
  );
  const applied = new Set(appliedResult.rows.map((row) => String(row.name)));

  const entries = await readdir(migrationsDir, { withFileTypes: true });
  const migrationNames = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const migrationName of migrationNames) {
    if (applied.has(migrationName)) {
      console.log(`Skipping applied migration ${migrationName}`);
      continue;
    }

    const migrationPath = path.join(
      migrationsDir,
      migrationName,
      "migration.sql"
    );
    const sql = await readFile(migrationPath, "utf8");
    const transaction = await client.transaction("write");

    try {
      await transaction.executeMultiple(sql);
      await transaction.execute({
        sql: 'INSERT INTO "__app_migrations" ("name") VALUES (?)',
        args: [migrationName],
      });
      await transaction.commit();
      console.log(`Applied migration ${migrationName}`);
    } finally {
      transaction.close();
    }
  }
} catch (error) {
  if (isUnauthorizedError(error)) {
    throw new Error(
      [
        "Turso rejected the database auth token with HTTP 401.",
        "Create a fresh token for this exact database and update Vercel:",
        "turso db tokens create <database-name>",
        "Then set DATABASE_AUTH_TOKEN or TURSO_AUTH_TOKEN to that token without quotes.",
      ].join("\n")
    );
  }

  throw error;
} finally {
  client.close();
}
