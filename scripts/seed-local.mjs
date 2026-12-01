import { initializeApp, deleteApp } from "firebase-admin/app";
import { getDataConnect } from "firebase-admin/data-connect";
import bcrypt from "bcryptjs";
import { localEnvironment, projectId, emulatorHost } from "./local-config.mjs";

// This script never reads .env.local and never accepts a remote target.
Object.assign(process.env, localEnvironment());
if (process.env.DATA_CONNECT_EMULATOR_HOST !== emulatorHost || !projectId.startsWith("demo-")) {
  throw new Error("Dane przykładowe można zapisać wyłącznie do lokalnego emulatora.");
}
const app = initializeApp({ projectId }, "local-seed");
const db = getDataConnect({ serviceId: "pcmaker-service", location: "europe-central2", connector: "default" }, app);
const id = (group, number) => `${group}0000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
const password = "Pcmaker123!";

try {
  await db.executeQuery("ListServiceTypes");
  const hash = await bcrypt.hash(password, 12);
  const users = [
    { email: "klient@pcmaker.local", firstName: "Anna", lastName: "Testowa", role: "CLIENT" },
    { email: "drugi@pcmaker.local", firstName: "Jan", lastName: "Testowy", role: "CLIENT" },
    { email: "technik@pcmaker.local", firstName: "Technik", lastName: "Testowy", role: "TECHNICIAN" },
    { email: "admin@pcmaker.local", firstName: "Admin", lastName: "Testowy", role: "ADMIN" },
  ].map((user, index) => ({ ...user, id: id("1", index + 1), password: hash, isActive: true }));
  await db.upsertMany("User", users);
  const services = ["Diagnostyka sprzętu", "Naprawa komputera", "Pomoc z oprogramowaniem"].map((name, index) => ({
    id: id("2", index + 1), name, description: "Usługa przykładowa w lokalnym emulatorze.", basePrice: 0, isActive: true,
  }));
  await db.upsertMany("ServiceType", services);
  const statuses = ["NEW", "ACCEPTED", "IN_PROGRESS", "WAITING_FOR_PARTS", "COMPLETED", "CANCELLED"];
  const tickets = Array.from({ length: 15 }, (_, index) => ({
    id: id("3", index + 1),
    ticketNumber: `LOCAL-${String(index + 1).padStart(4, "0")}`,
    clientId: users[index < 12 ? 0 : 1].id,
    serviceTypeId: services[index % services.length].id,
    title: `Przykładowa usterka stanowiska ${index + 1}`,
    description: "Lokalne zgłoszenie do sprawdzania listy, paginacji i dostępu właściciela.",
    deviceName: `Komputer testowy ${index + 1}`,
    priority: ["NORMAL", "LOW", "HIGH", "URGENT"][index % 4],
    status: statuses[index % statuses.length],
    createdAt: new Date(Date.UTC(2026, 0, 1, 12, index)).toISOString(),
  }));
  // Re-running the seed must not reset assignments/statuses or contradict history.
  const { data: existing } = await db.executeGraphqlRead(
    "query ExistingLocalTickets($ids: [UUID!]!) { serviceTickets(where: { id: { in: $ids } }, limit: 15) { id } }",
    { variables: { ids: tickets.map((ticket) => ticket.id) } },
  );
  const existingIds = new Set(existing.serviceTickets.map((ticket) => ticket.id));
  const missing = tickets.filter((ticket) => !existingIds.has(ticket.id.replaceAll("-", "")));
  if (missing.length) await db.insertMany("ServiceTicket", missing);
  console.log(`Gotowe: ${users.length} konta, ${services.length} usługi, ${tickets.length} zgłoszeń w ${projectId} (${emulatorHost}).`);
  console.log(`Loginy: ${users.map((user) => user.email).join(", ")}`);
  console.log(`Hasło wyłącznie do kont lokalnych: ${password}`);
  console.log("Dane początkowe: klient ma 12 zgłoszeń, drugi klient 3. Seed dodaje tylko brakujące zgłoszenia; zachowuje przypisania, statusy i historię.");
} catch (error) {
  console.error("Nie udało się przygotować danych lokalnych. Uruchom najpierw npm run emulator.");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await deleteApp(app);
}
