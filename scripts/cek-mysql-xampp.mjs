import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const rootDir = process.cwd();
const envPath = path.join(rootDir, ".env");
const schemaPath = path.join(rootDir, "prisma", "schema.prisma");

function readEnvDatabaseUrl() {
  if (!fs.existsSync(envPath)) return null;
  const content = fs.readFileSync(envPath, "utf8");
  const match = content.match(/^\s*DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
  return match ? match[1].trim() : null;
}

function readPrismaProvider() {
  if (!fs.existsSync(schemaPath)) return null;
  const content = fs.readFileSync(schemaPath, "utf8");
  const match = content.match(/datasource\s+db\s*\{[\s\S]*?provider\s*=\s*"([^"]+)"/);
  return match ? match[1].trim() : null;
}

function parseMysqlHostPort(url) {
  if (!url || !url.startsWith("mysql://")) {
    return { host: "127.0.0.1", port: 3306, dbName: "e_survey_polri" };
  }
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname || "127.0.0.1",
      port: Number(parsed.port || 3306),
      dbName: parsed.pathname.replace(/^\//, "") || "e_survey_polri",
    };
  } catch {
    return { host: "127.0.0.1", port: 3306, dbName: "e_survey_polri" };
  }
}

function checkTcpPort(host, port, timeoutMs = 2500) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;

    const finish = (ok, reason) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve({ ok, reason });
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true, "Terhubung"));
    socket.once("timeout", () => finish(false, "Timeout (service belum merespons)"));
    socket.once("error", (err) => finish(false, err.code || err.message));
    socket.connect(port, host);
  });
}

async function main() {
  console.log("=== Pemeriksaan Kesiapan Migrasi MySQL XAMPP (E-Survey Polri) ===\n");

  const provider = readPrismaProvider();
  const dbUrl = readEnvDatabaseUrl();
  const { host, port, dbName } = parseMysqlHostPort(dbUrl);
  const xamppMysqlExe = "C:\\xampp\\mysql\\bin\\mysql.exe";
  const hasXamppBin = fs.existsSync(xamppMysqlExe);

  console.log(`1. Provider prisma/schema.prisma : ${provider ?? "(tidak ditemukan)"}`);
  console.log(
    `2. DATABASE_URL di .env          : ${
      dbUrl ? (dbUrl.startsWith("mysql://") ? `mysql://...@${host}:${port}/${dbName}` : dbUrl) : "(belum ada .env)"
    }`
  );
  console.log(
    `3. Binary XAMPP MySQL            : ${hasXamppBin ? `Ditemukan (${xamppMysqlExe})` : "Tidak terdeteksi di C:\\xampp\\mysql\\bin"}`
  );

  const tcp = await checkTcpPort(host, port);
  console.log(
    `4. Layanan MySQL (${host}:${port}) : ${tcp.ok ? "AKTIF (siap menerima koneksi)" : `TIDAK AKTIF (${tcp.reason})`}`
  );

  console.log("\n--- Ringkasan Langkah Selanjutnya ---");

  if (!tcp.ok) {
    console.log("- Nyalakan modul MySQL melalui XAMPP Control Panel terlebih dahulu.");
    console.log("- Setelah MySQL berstatus Running (hijau), jalankan ulang: npm run db:check:mysql");
  }

  if (provider !== "mysql") {
    console.log('- Ubah provider di prisma/schema.prisma dari "sqlite" menjadi "mysql".');
  }

  if (!dbUrl || !dbUrl.startsWith("mysql://")) {
    console.log(
      `- Ubah DATABASE_URL di .env menjadi: DATABASE_URL="mysql://root:@localhost:3306/${dbName}"`
    );
  }

  if (tcp.ok && provider === "mysql" && dbUrl?.startsWith("mysql://")) {
    console.log("- Konfigurasi sudah selaras dan port MySQL aktif!");
    console.log("- Pastikan database sudah dibuat di phpMyAdmin / CLI:");
    console.log(`  CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    console.log("- Lalu sinkronkan skema dan isi data awal:");
    console.log("  npx prisma generate");
    console.log("  npx prisma db push");
    console.log("  npm run db:seed");
  } else {
    console.log("\nCatatan: Saat ini aplikasi tetap aman dijalankan dengan SQLite default.");
  }
}

main().catch((err) => {
  console.error("Gagal menjalankan pemeriksaan MySQL:", err);
  process.exitCode = 1;
});
