import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export class DatabaseConfigurationError extends Error {
  constructor() {
    super('The Neon database is not configured.');
    this.name = 'DatabaseConfigurationError';
  }
}

type Database = ReturnType<typeof drizzle>;

let database: Database | null = null;

export function getDb(): Database {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new DatabaseConfigurationError();

  database ??= drizzle(neon(connectionString), { schema });
  return database;
}
