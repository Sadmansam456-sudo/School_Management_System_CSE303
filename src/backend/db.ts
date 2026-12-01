import "server-only";
import { neon } from "@neondatabase/serverless";

export function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured. Add the Neon connection string to the server environment.");
  }
  return neon(connectionString);
}

export async function query<Row extends Record<string, unknown>>(
  statement: string,
  parameters: unknown[] = [],
): Promise<Row[]> {
  const rows = await getSql().query(statement, parameters);
  // Each caller supplies the row shape for its fixed SELECT projection.
  return rows as Row[];
}
