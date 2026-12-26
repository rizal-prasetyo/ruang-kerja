const { existsSync } = require("node:fs");
const { resolve } = require("node:path");

const envFile = resolve(__dirname, ".env");
if (existsSync(envFile) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envFile);
}

const rawPort = (process.env.PORT ?? "3000").trim();
const port = Number(rawPort);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT "${rawPort}". Use an integer between 1 and 65535.`);
}

const hostname = (process.env.HOSTNAME ?? "127.0.0.1").trim() || "127.0.0.1";
const dbPath = process.env.WORKLIST_DB_PATH?.trim();
const uploadDir = process.env.WORKLIST_UPLOAD_DIR?.trim();
const basePath = process.env.BASE_PATH?.trim();

// PM2 daemon bisa berjalan di Node lain (mis. Node sistem), jadi interpreter ditentukan di sini.
const interpreter = process.env.NODE_BINARY?.trim() || process.execPath;
if (!process.env.NODE_BINARY?.trim() && Number(process.versions.node.split(".")[0]) < 26) {
  throw new Error(`Butuh Node 26, sekarang ${process.version}. Jalankan "nvm use" atau isi NODE_BINARY di .env.`);
}

module.exports = {
  apps: [
    {
      name: "ruangkerja",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      interpreter,
      args: ["start", "--hostname", hostname, "--port", String(port)],
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      kill_timeout: 5000,
      time: true,
      env: {
        NODE_ENV: "production",
        PORT: String(port),
        HOSTNAME: hostname,
        ...(basePath ? { BASE_PATH: basePath } : {}),
        ...(dbPath ? { WORKLIST_DB_PATH: dbPath } : {}),
        ...(uploadDir ? { WORKLIST_UPLOAD_DIR: uploadDir } : {}),
      },
    },
  ],
};
