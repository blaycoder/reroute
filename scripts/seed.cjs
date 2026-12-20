// Run with tsx. No implicit .env loading or default connection.
const { Client } = require("pg");
const { readFileSync } = require("node:fs");
const { QUESTION_BANK } = require("../src/data/question-bank");

async function seed() {
  if (!process.env.SEED_DATABASE_URL) throw new Error("Set SEED_DATABASE_URL explicitly");
  const client = new Client({ connectionString: process.env.SEED_DATABASE_URL });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(readFileSync("migrations/phase2.sql", "utf8"));
    for (const q of QUESTION_BANK) {
      await client.query(
        `INSERT INTO reroute_private.questions (id, subject, topic, purpose, content)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (id) DO UPDATE SET subject=EXCLUDED.subject, topic=EXCLUDED.topic,
         purpose=EXCLUDED.purpose, content=EXCLUDED.content`,
        [q.id, q.subject, q.topic, q.purpose, JSON.stringify(q)]
      );
    }
    await client.query("COMMIT");
    console.log("Synced", QUESTION_BANK.length, "questions");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

seed().catch(error => {
  console.error("Seed failed", error.code ?? error.message);
  process.exitCode = 1;
});
