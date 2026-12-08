"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { randomBytes, scryptSync } = require("node:crypto");
const { PGlite } = require("@electric-sql/pglite");
const { drizzle } = require("drizzle-orm/pglite");
const { migrate } = require("drizzle-orm/pglite/migrator");

const tables = ["categories", "colors", "products", "variants", "offers", "coupons", "settings"];
const root = path.resolve(__dirname, "..");
const data = path.join(root, ".data");
const target = path.join(data, "pglite");
const envFile = path.join(root, ".env.local");
const loginFile = path.join(root, "..", "MAT_KHAU_ADMIN_LAN_DAU.txt");
const passwordHeading = "Mat khau khoi tao: ";

function existingValue(file, prefix) {
  if (!fs.existsSync(file)) return undefined;
  return fs.readFileSync(file, "utf8").split(/\r?\n/).find(line => line.startsWith(prefix))?.slice(prefix.length);
}

async function main() {
  if (fs.existsSync(path.join(target, "PG_VERSION"))) {
    if (!existingValue(envFile, "SESSION_SECRET=")) throw Error("Thieu app\\.env.local cua ban cai nay. Hay khoi phuc tep tu ban sao luu.");
    return;
  }
  fs.mkdirSync(data, { recursive: true });
  const lockPath = path.join(data, "dang-cai-dat.lock");
  const lock = fs.openSync(lockPath, "wx");
  let scratch, client;
  try {
    const sessionSecret = existingValue(envFile, "SESSION_SECRET=") || randomBytes(32).toString("hex");
    if (!fs.existsSync(envFile)) fs.writeFileSync(envFile, "SESSION_SECRET=" + sessionSecret + "\n", { flag: "wx" });
    if (!existingValue(envFile, "SESSION_SECRET=")) throw Error("Cau hinh app\\.env.local khong co SESSION_SECRET.");
    const password = existingValue(loginFile, passwordHeading) || randomBytes(15).toString("base64url");
    if (!fs.existsSync(loginFile)) {
      fs.writeFileSync(loginFile, [
        "Velura - Tai khoan quan tri lan dau", "Tai khoan: admin", passwordHeading + password,
        "Vao muc Tai khoan de doi mat khau, sau do xoa tep nay.", "",
      ].join("\r\n"), { flag: "wx" });
    }
    const salt = randomBytes(16).toString("hex");
    const hash = salt + ":" + scryptSync(password, salt, 64).toString("hex");
    const { catalog } = JSON.parse(fs.readFileSync(path.join(root, "local-catalog.json"), "utf8"));
    scratch = fs.mkdtempSync(path.join(data, "setup-"));
    client = new PGlite(scratch);
    await migrate(drizzle(client), { migrationsFolder: path.join(root, "drizzle") });
    await client.transaction(async tx => {
      for (const table of tables) {
        await tx.query("INSERT INTO " + table + " SELECT * FROM jsonb_populate_recordset(NULL::" + table + ", $1::jsonb)", [JSON.stringify(catalog[table])]);
        if (table !== "settings") {
          await tx.query("SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE(MAX(id), 1), COUNT(*) > 0) FROM " + table, [table]);
        }
      }
      await tx.query("INSERT INTO users (name, username, password_hash, role) VALUES ($1, 'admin', $2, 'admin')", ["Velura Admin", hash]);
    });
    await client.close();
    client = undefined;
    fs.renameSync(scratch, target);
    scratch = undefined;
    console.log("Da khoi tao du lieu. Mo MAT_KHAU_ADMIN_LAN_DAU.txt de dang nhap.");
  } finally {
    if (client) await client.close().catch(() => {});
    if (scratch) fs.rmSync(scratch, { recursive: true, force: true });
    fs.closeSync(lock);
    fs.unlinkSync(lockPath);
  }
}

main().catch(error => {
  console.error(error.code === "EEXIST" ? "Dang co phien cai dat khac. Xem huong dan Neu cai dat bi gian doan." : error.message);
  process.exitCode = 1;
});
