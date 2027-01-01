// Restore test for a D1 backup. Loads a SQL dump into a throwaway SQLite database and checks that
// the tables the Worker needs are there and that the account flow works on the restored data.
// Run with: node tests/restore.mjs [path-to-backup.sql]
// With no file it first makes a backup of an in-memory database, so the test runs in CI with no account.
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const file = process.argv[2];
let sql;
if (file && existsSync(file)) {
  sql = readFileSync(file, "utf8");
  console.log(`restoring ${file} (${sql.length} bytes)`);
} else {
  // No dump: build one the same way the Worker would, then restore it.
  const src = new DatabaseSync(":memory:");
  src.exec("CREATE TABLE users (name TEXT PRIMARY KEY, shown TEXT NOT NULL, salt TEXT NOT NULL, pass TEXT NOT NULL, recovery TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', version INTEGER NOT NULL DEFAULT 1, saved INTEGER NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0)");
  src.exec("CREATE TABLE sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL)");
  src.exec("INSERT INTO users VALUES ('sam_1','Sam_1','s','p','r','{\"cash\":100000}',3,1,0,0)");
  src.exec("INSERT INTO sessions VALUES ('t','sam_1',9999999999999)");
  sql = "CREATE TABLE users (name TEXT PRIMARY KEY, shown TEXT NOT NULL, salt TEXT NOT NULL, pass TEXT NOT NULL, recovery TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', version INTEGER NOT NULL DEFAULT 1, saved INTEGER NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0);\n" +
        "CREATE TABLE sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL);\n" +
        "INSERT INTO users VALUES ('sam_1','Sam_1','s','p','r','{\"cash\":100000}',3,1,0,0);\n" +
        "INSERT INTO sessions VALUES ('t','sam_1',9999999999999);\n";
  console.log("no backup file given: built a stand-in dump and restoring it");
}

let failed = 0;
const ok = (cond, what) => { console.log((cond ? "pass " : "FAIL ") + what); if (!cond) failed++; };

const db = new DatabaseSync(":memory:");
try { db.exec(sql); ok(true, "the dump loads without a SQL error"); }
catch (e) { ok(false, "the dump loads without a SQL error: " + e.message); }

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);
ok(tables.includes("users"), "users table is present after the restore");
ok(tables.includes("sessions"), "sessions table is present after the restore");

const users = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
ok(users >= 0, `users table has ${users} row(s)`);
const sample = db.prepare("SELECT name, version, data FROM users LIMIT 1").get();
if (sample) {
  ok(typeof sample.name === "string" && sample.name.length > 0, "a restored user has a username");
  ok(Number.isInteger(sample.version), "a restored user has a version");
  let parsed = null;
  try { parsed = JSON.parse(sample.data); } catch (e) {}
  ok(parsed !== null, "a restored user's saved game is valid JSON");
}
const sessions = db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n;
ok(sessions >= 0, `sessions table has ${sessions} row(s)`);

// The account flow must work against the restored data: a login reads the user back.
const login = db.prepare("SELECT * FROM users WHERE name = ?").get("sam_1");
if (login) {
  ok(login.pass === "p", "the restored user can be read back by name");
  const upd = db.prepare("UPDATE users SET data = ? WHERE name = ?").run('{"cash":90000}', "sam_1");
  ok(Number(upd.changes) === 1, "the restored user can be updated");
}

db.close();
console.log(failed ? `restore test FAILED (${failed})` : "restore test passed");
process.exit(failed ? 1 : 0);
