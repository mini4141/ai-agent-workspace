import { drizzle } from "drizzle-orm/node-postgres";
import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import pg from "pg";

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  due: text("due"),
  source: text("source").notNull().default("manual"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export function connect(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set");
  const ssl = process.env.DATABASE_SSL === "1" ? { rejectUnauthorized: false } : undefined;
  const pool = new pg.Pool({ connectionString: url, ssl, max: 5 });
  return { pool, db: drizzle(pool) };
}

export type Db = ReturnType<typeof connect>["db"];

const MIGRATION = `
CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  due TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);`;

export async function migrate(pool: pg.Pool) {
  await pool.query(MIGRATION);
}

const DEMO_NOTES = [
  ["Quarterly report outline", "Sections: revenue, churn, roadmap. The report draft is due next week and needs a review."],
  ["Onboarding checklist", "Laptop, accounts, intro call with the team, first small pull request."],
  ["Roadmap ideas", "Agent tools for calendar lookups, shared call rooms, weekly summary emails (mocked)."],
  ["Incident retro", "Database failover took 4 minutes. Add a runbook and an alert on replication lag."],
  ["Call notes: design sync", "Agreed on GraphQL for the API and MCP for agent tools. Next sync Thursday."],
];

export async function seed(db: Db) {
  const existing = await db.select().from(notes).limit(1);
  if (existing.length > 0) return 0;
  await db.insert(notes).values(DEMO_NOTES.map(([title, body]) => ({ title, body })));
  return DEMO_NOTES.length;
}
