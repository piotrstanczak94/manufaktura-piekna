import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import type { Database } from "./store.server";

export function localDatabase(path = ":memory:"): Database {
  const db = new DatabaseSync(path);
  db.exec("BEGIN IMMEDIATE");
  try {
    const version = Number(
      db.prepare("PRAGMA user_version").get()?.["user_version"] ?? 0,
    );
    // Older local files applied 0001 before the app tracked migration versions.
    const hasInitialSchema = db
      .prepare(
        "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'slots'",
      )
      .get();
    const applied = version || Number(Boolean(hasInitialSchema));
    const migrations = readdirSync("migrations")
      .filter((name) => /^\d+_.+\.sql$/.test(name))
      .sort();
    for (const migration of migrations) {
      const next = Number(migration.split("_", 1)[0]);
      if (next <= applied) continue;
      db.exec(readFileSync(`migrations/${migration}`, "utf8"));
      db.exec(`PRAGMA user_version = ${next}`);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }
  return {
    async read<T>(sql: string, ...args: (string | number | null)[]) {
      return db.prepare(sql).all(...args) as T[];
    },
    async write(sql, ...args) {
      return Number(db.prepare(sql).run(...args).changes);
    },
  };
}
