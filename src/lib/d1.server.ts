import type { Database } from "./store.server";

type Value = string | number | null;
interface Statement {
  bind(...params: Value[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}

export interface D1Binding {
  prepare(query: string): Statement;
}

export function d1Database(binding: D1Binding): Database {
  return {
    async read<T>(sql: string, ...args: Value[]) {
      const stmt = binding.prepare(sql);
      return (await (args.length ? stmt.bind(...args) : stmt).all<T>()).results;
    },
    async write(sql, ...args) {
      return (
        await binding
          .prepare(sql)
          .bind(...args)
          .run()
      ).meta.changes;
    },
  };
}
