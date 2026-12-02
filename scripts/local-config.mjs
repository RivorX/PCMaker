import { readFileSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export const projectRoot = fileURLToPath(new URL("../", import.meta.url));
export const projectId = "demo-pcmaker";
const config = JSON.parse(readFileSync(resolve(projectRoot, "firebase.json"), "utf8"));
const { host, port } = config.emulators.dataconnect;
if (host !== "127.0.0.1" || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Lokalny emulator musi nasłuchiwać na 127.0.0.1 i prawidłowym porcie.");
}
export const emulatorHost = `${host}:${port}`;

export function localEnvironment() {
  const localDir = resolve(projectRoot, ".firebase");
  mkdirSync(localDir, { recursive: true });
  const secretFile = resolve(localDir, "local-session-secret");
  if (!existsSync(secretFile)) writeFileSync(secretFile, randomBytes(48).toString("hex"), { flag: "wx" });
  return {
    ...process.env,
    PCMAKER_LOCAL: "true",
    FIREBASE_PROJECT_ID: projectId,
    GCLOUD_PROJECT: projectId,
    GOOGLE_CLOUD_PROJECT: projectId,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: `${projectId}.firebaseapp.com`,
    NEXT_PUBLIC_FIREBASE_API_KEY: "local-emulator-only",
    NEXT_PUBLIC_DATA_CONNECT_EMULATOR_HOST: emulatorHost,
    DATA_CONNECT_EMULATOR_HOST: emulatorHost,
    SESSION_SECRET: readFileSync(secretFile, "utf8").trim(),
    // Empty values also prevent Next.js from loading cloud credentials from .env.local.
    GOOGLE_APPLICATION_CREDENTIALS: "",
    FIREBASE_TOKEN: "",
    FIREBASE_DATACONNECT_POSTGRESQL_STRING: "",
    ADMIN_USERNAME: "",
    ADMIN_PASSWORD: "",
    ADMIN_EMAIL: "",
    FIREBASE_EMULATORS_PATH: resolve(localDir, "emulator-cache"),
  };
}
