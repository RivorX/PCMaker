import "server-only";
import { existsSync } from "node:fs";
import { getApps, initializeApp } from "firebase-admin/app";
import { getDataConnect } from "firebase-admin/data-connect";

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "pcmaker-b0b0a";
const renderCredentialPath = "/etc/secrets/firebase-admin.json";
const localCredentialPath = "./secrets/firebase-admin.json";
if (
  process.env.RENDER === "true" &&
  process.env.GOOGLE_APPLICATION_CREDENTIALS === undefined &&
  existsSync(renderCredentialPath)
) {
  process.env.GOOGLE_APPLICATION_CREDENTIALS = renderCredentialPath;
} else if (
  process.env.RENDER !== "true" &&
  process.env.GOOGLE_APPLICATION_CREDENTIALS === undefined &&
  existsSync(localCredentialPath)
) {
  process.env.GOOGLE_APPLICATION_CREDENTIALS = localCredentialPath;
}
if (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && projectId !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
  throw new Error("FIREBASE_PROJECT_ID i NEXT_PUBLIC_FIREBASE_PROJECT_ID muszą wskazywać ten sam projekt.");
}
if ((process.env.DATA_CONNECT_EMULATOR_HOST || process.env.NEXT_PUBLIC_DATA_CONNECT_EMULATOR_HOST) &&
    (process.env.DATA_CONNECT_EMULATOR_HOST !== process.env.NEXT_PUBLIC_DATA_CONNECT_EMULATOR_HOST ||
     (process.env.PCMAKER_LOCAL !== "true" || !projectId.startsWith("demo-")))) {
  throw new Error("Konfiguracja emulatora klienta i serwera musi wskazywać ten sam lokalny projekt.");
}

const adminApp = getApps().find((app) => app.name === "[DEFAULT]") ?? initializeApp({ projectId });
// Admin SDK 14 caches Data Connect by service and location within each app.
// A named app keeps ticket operations on their own connector in the same project.
const ticketsApp = getApps().find((app) => app.name === "service-tickets")
  ?? initializeApp({ projectId }, "service-tickets");

// This client is server-only. It can execute Data Connect operations protected
// with @auth(level: NO_ACCESS), such as the credential lookup used by login.
const service = {
  serviceId: "pcmaker-service",
  location: "europe-central2",
};
export const adminDataConnect = getDataConnect({ ...service, connector: "default" }, adminApp);
export const ticketDataConnect = getDataConnect({ ...service, connector: "service-tickets" }, ticketsApp);
