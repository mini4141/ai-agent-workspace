import { desc, ilike, or } from "drizzle-orm";
import { createSchema, createYoga } from "graphql-yoga";
import { notes, tasks, type Db } from "./db";
import { tasksCreated } from "./metrics";

const typeDefs = /* GraphQL */ `
  type Note { id: ID!  title: String!  body: String!  createdAt: String! }
  type Task { id: ID!  title: String!  due: String  source: String!  createdAt: String! }
  type Query {
    notes(search: String): [Note!]!
    tasks: [Task!]!
  }
  type Mutation {
    createNote(title: String!, body: String!): Note!
    createTask(title: String!, due: String, source: String): Task!
  }
`;

const out = <T extends { id: number; createdAt: Date }>(row: T) => ({
  ...row,
  id: String(row.id),
  createdAt: row.createdAt.toISOString(),
});

export function buildYoga(db: Db) {
  const schema = createSchema({
    typeDefs,
    resolvers: {
      Query: {
        notes: async (_: unknown, args: { search?: string }) => {
          const q = args.search ? `%${args.search}%` : null;
          const rows = await db
            .select()
            .from(notes)
            .where(q ? or(ilike(notes.title, q), ilike(notes.body, q)) : undefined)
            .orderBy(desc(notes.id));
          return rows.map(out);
        },
        tasks: async () => (await db.select().from(tasks).orderBy(desc(tasks.id))).map(out),
      },
      Mutation: {
        createNote: async (_: unknown, args: { title: string; body: string }) =>
          out((await db.insert(notes).values(args).returning())[0]),
        createTask: async (_: unknown, args: { title: string; due?: string; source?: string }) => {
          const [row] = await db
            .insert(tasks)
            .values({ title: args.title, due: args.due ?? null, source: args.source ?? "manual" })
            .returning();
          tasksCreated.inc({ source: row.source });
          return out(row);
        },
      },
    },
  });
  return createYoga({ schema, graphqlEndpoint: "/graphql", landingPage: false, logging: false });
}
