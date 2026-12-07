import { buildApp } from "./app";
import { connect, migrate, seed } from "./db";

if (process.argv[2] === "seed") {
  const { pool, db } = connect();
  await migrate(pool);
  console.log(JSON.stringify({ msg: "seeded", notes: await seed(db) }));
  await pool.end();
} else {
  const app = await buildApp();
  await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 4010) });
}
