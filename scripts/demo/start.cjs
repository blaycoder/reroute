// Local demo only. No demo routes or test data are added to the deployed app.
const path = require("node:path");
const http = require("node:http");
const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const { PGLiteSocketServer } = require("@electric-sql/pglite-socket");

const host = "127.0.0.1";
const port = 3100;
const origin = "http://" + host + ":" + port;
process.env.NODE_ENV = "production";
process.env.NEXT_TELEMETRY_DISABLED = "1";
process.env.DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:57190/postgres?sslmode=disable";
process.env.OPENAI_API_KEY = "";
process.env.ZHIPU_API_KEY = "";

// Build the ephemeral tables from Prisma's physical names and column types.
// This exercises the application client, not a production migration rehearsal.
async function database() {
  const db = new PGlite();
  const tables = require("../../src/prisma/contract.json").storage.namespaces.public.entries.table;
  for (const [table, info] of Object.entries(tables)) {
    const fields = Object.entries(info.columns).map(([name, column]) =>
      '"' + name + '" ' + column.nativeType +
      (name === "id" ? " PRIMARY KEY" : "") +
      (name === "targetExam" ? " DEFAULT 'JAMB'" : "") +
      (column.nullable ? "" : " NOT NULL")
    );
    await db.exec('CREATE TABLE "' + table + '" (' + fields.join(",") + ')');
  }
  const server = new PGLiteSocketServer({ db, host, port: 57190, maxConnections: 10 });
  await server.start();
  process.env.SEED_DATABASE_URL = process.env.DATABASE_URL;
  const run = require("node:util").promisify(require("node:child_process").execFile);
  await run(process.execPath, ["--import", "tsx", "scripts/seed.cjs"], { windowsHide: true });
}

async function post(endpoint, body) {
  const res = await fetch(origin + "/api/" + endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  assert.ok(res.ok, endpoint + " returned " + res.status);
  return res.json();
}

async function seed(name, confidence, expected) {
  const details = { targetScore: 280, subject: "Mathematics" };
  const { studentId } = await post("students", { ...details, name });
  let session = await post("diagnostic/start", { ...details, studentId });
  const { diagnosticId } = session;
  // Identical responses and pace. The two Algebra slips carry different tags.
  const choices = { alg: "CAA", sim: "CBA", ind: "ACA", geo: "DAA" };
  for (let i = 0; i < 12; i++) {
    const { id } = session.question;
    const [, topic, index] = id.split("_");
    const selectedOption = choices[topic][Number(index) - 1];
    session = (await post("diagnostic/answer", {
      diagnosticId, questionId: id, selectedOption, confidence, responseTimeSeconds: 35,
    })).progress;
  }
  const { learnerProfile, priorityTopic } = await post("diagnostic/complete", { diagnosticId });
  const lesson = await post("intervention/generate", { studentId, topic: priorityTopic });
  assert.equal(priorityTopic, "Algebra");
  assert.equal(lesson.actionType, expected);
  assert.equal(learnerProfile.overall.accuracy, 7 / 12);
  const gap = Math.round(learnerProfile.overall.confidenceCalibration * 100);
  console.log(name, "7/12", confidence, gap, lesson.actionType);
  return { name, confidence, gap, studentId, diagnosticId, targetScore: 280, action: lesson.actionType };
}

async function main() {
  await database();
  const app = require("next")({
    dev: false, hostname: host, port,
    dir: path.resolve(process.env.REROUTE_BUILD_DIR || "."),
  });
  await app.prepare();
  const handler = app.getRequestHandler();
  let profiles;
  const server = http.createServer((req, res) => {
    if (req.url !== "/demo") return handler(req, res);
    res.setHeader("Cache-Control", "no-store");
    if (!profiles) { res.writeHead(503); return res.end("Preparing demo students…"); }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(require("node:fs").readFileSync(path.join(__dirname, "index.html"), "utf8")
      .replace("__PROFILES__", JSON.stringify(profiles)));
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, host, resolve));
  profiles = [
    await seed("Ada", "high", "misconception_check"),
    await seed("Tobi", "low", "foundational_remediation"),
  ];
  console.log("Demo ready at " + origin + "/demo");
}

main().catch(error => { console.error(error.message); process.exit(1); });
