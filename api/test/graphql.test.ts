import { afterAll, beforeAll, expect, test } from "vitest";
import { connect, migrate } from "../src/db";
import { buildYoga } from "../src/schema";

const { pool, db } = connect(process.env.DATABASE_URL ?? "postgres://aaw:aaw-local-dev@localhost:56433/aaw");
const yoga = buildYoga(db);

async function gql(query: string, variables: Record<string, unknown> = {}) {
  const res = await yoga.fetch("http://test/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = (await res.json()) as { data: any; errors?: unknown };
  expect(json.errors).toBeUndefined();
  return json.data;
}

beforeAll(async () => migrate(pool));
afterAll(async () => pool.end());

test("createTask then tasks round-trips through Postgres", async () => {
  const title = `integration task ${Date.now()}`;
  const created = await gql(
    `mutation($title: String!) { createTask(title: $title, source: "test") { id title source } }`,
    { title },
  );
  expect(created.createTask.title).toBe(title);
  const listed = await gql(`{ tasks { id title source } }`);
  expect(listed.tasks.map((t: { title: string }) => t.title)).toContain(title);
});

test("createNote then notes(search) finds it", async () => {
  const marker = `marker${Date.now()}`;
  await gql(`mutation($b: String!) { createNote(title: "integration note", body: $b) { id } }`, { b: `hello ${marker}` });
  const found = await gql(`query($s: String) { notes(search: $s) { title body } }`, { s: marker });
  expect(found.notes).toHaveLength(1);
});
