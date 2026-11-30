export type Query = (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export interface Backup {
  format: "univer25-backup-1";
  createdAt: string;
  tables: Record<string, Record<string, unknown>[]>;
  [meta: string]: unknown;
}
export const BACKUP_SCHEMAS: string[];
export const BACKUP_AUTH_TABLES: string[];
export function backupTables(query: Query): Promise<string[]>;
export function dumpDatabase(query: Query, meta?: Record<string, unknown>): Promise<Backup>;
export function restoreDatabase(query: Query, backup: Backup): Promise<Record<string, number>>;
