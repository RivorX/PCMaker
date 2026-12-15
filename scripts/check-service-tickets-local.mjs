import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const origin = "http://127.0.0.1:3001";
const tickets = "/api/v1/service-tickets";
const staffTickets = "/api/v1/staff/service-tickets";
const adminTickets = "/api/v1/admin/service-tickets";
const adminStaff = "/api/v1/admin/service-staff";

async function request(path, { status = 200, cookie, method = "GET", body, key } = {}) {
  const headers = {
    ...(cookie && { cookie }), ...(body && { "content-type": "application/json", origin }),
    ...(key && { "idempotency-key": key }),
  };
  const response = await fetch(`${origin}${path}`, {
    method, headers, body: JSON.stringify(body), redirect: "error", signal: AbortSignal.timeout(45_000),
  });
  const json = await response.json();
  const expectedStatuses = Array.isArray(status) ? status : [status];
  assert.ok(expectedStatuses.includes(response.status),
    `${method} ${path}: oczekiwano ${expectedStatuses.join("/")}, otrzymano ${response.status} ${json.error ?? ""}`);
  if (path !== "/api/v1/auth/login" && path !== "/api/v1/service-types") {
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  return { json, response };
}

async function login(account, role) {
  const { json, response } = await request("/api/v1/auth/login", {
    method: "POST", body: { identifier: `${account}@pcmaker.local`, password: "Pcmaker123!" },
  });
  assert.equal(json.role, role);
  const session = response.headers.getSetCookie().find((value) => value.startsWith("pcmaker_session="));
  assert.ok(session, `Brak sesji dla roli ${role}.`);
  return session.split(";")[0];
}

async function listTicket(path, ticketNumber, cookie, view) {
  const query = new URLSearchParams({ number: ticketNumber, status: "all", ...(view && { view }) });
  const { json } = await request(`${path}?${query}`, { cookie });
  return json.data;
}

function assertSummary(rows, id) {
  assert.deepEqual(rows.map((row) => row.id), [id]);
  for (const field of ["clientId", "technicianId", "deviceSerialNumber", "description", "estimatedCost", "finalCost", "history"]) {
    assert.equal(Object.hasOwn(rows[0], field), false, `Podsumowanie zawiera pole ${field}.`);
  }
}

await request(tickets, { status: 401 });
const owner = await login("klient", "CLIENT");
const otherClient = await login("drugi", "CLIENT");
const technician = await login("technik", "TECHNICIAN");
const admin = await login("admin", "ADMIN");
const { json: services } = await request("/api/v1/service-types");
const service = services.data.find(({ name }) => name === "Diagnostyka sprzętu");
assert.ok(service, "Brak lokalnej usługi. Uruchom npm run seed:local.");

const key = randomUUID();
const form = {
  serviceTypeId: service.id, title: `Test odbioru ${randomUUID()}`, description: "Dane testowe z emulatora.",
  deviceSerialNumber: "NUMER-TESTOWY",
};
const createOptions = { method: "POST", cookie: owner, body: form, key };
await request(tickets, { ...createOptions, key: "niepoprawny-uuid", status: 400 });
const attempts = await Promise.all([
  request(tickets, { ...createOptions, status: [200, 201] }),
  request(tickets, { ...createOptions, status: [200, 201] }),
]);
assert.deepEqual(attempts.map(({ response }) => response.status).sort(), [200, 201]);
const ticket = attempts[0].json.data;
assert.equal(ticket.status, "NEW");
assert.deepEqual(attempts[1].json.data, ticket);
const { json: conflictingCreate } = await request(tickets, {
  ...createOptions, body: { ...form, title: "Zmienione zgłoszenie" }, status: 409,
});
assert.equal(conflictingCreate.error, "idempotency_conflict");
const path = `${tickets}/${ticket.id}`;
assertSummary(await listTicket(tickets, ticket.ticketNumber, owner), ticket.id);
assert.deepEqual(await listTicket(tickets, ticket.ticketNumber, otherClient), []);
assert.deepEqual(await listTicket(tickets, ticket.ticketNumber, technician), []);
await request(path, { cookie: otherClient, status: 404 });
await request(path, { cookie: technician, status: 404 });
await request(staffTickets, { cookie: owner, status: 403 });
await request(adminTickets, { cookie: technician, status: 403 });
await request(adminStaff, { cookie: owner, status: 403 });
assertSummary(await listTicket(adminTickets, ticket.ticketNumber, admin), ticket.id);
assertSummary(await listTicket(staffTickets, ticket.ticketNumber, technician, "available"), ticket.id);
console.log("OK: utworzenie bez duplikatów, konflikt danych i widoczność dla poszczególnych ról");

await request(`${path}/claim`, { cookie: technician, method: "POST", body: {} });
assert.deepEqual(await listTicket(staffTickets, ticket.ticketNumber, technician, "available"), []);
assertSummary(await listTicket(staffTickets, ticket.ticketNumber, technician, "assigned"), ticket.id);
await request(`${path}/status`, {
  cookie: technician, method: "PATCH", body: { status: "IN_PROGRESS", expectedStatus: "ACCEPTED" },
});
const { json: inProgress } = await request(path, { cookie: technician });
assert.equal(inProgress.data.status, "IN_PROGRESS");
const costs = { estimatedCost: 120.5, finalCost: null, expectedUpdatedAt: inProgress.data.updatedAt };
await request(`${path}/costs`, { cookie: owner, method: "PATCH", body: costs, status: 403 });
await request(`${path}/costs`, { cookie: technician, method: "PATCH", body: costs });
const { json: ownDetail } = await request(path, { cookie: owner });
assert.equal(ownDetail.data.estimatedCost, 120.5);
assert.equal(ownDetail.data.finalCost ?? null, null);
assert.equal(ownDetail.data.deviceSerialNumber, "NUMER-TESTOWY");
assert.equal(ownDetail.workflow.canEditCosts, false);
const { json: replay } = await request(tickets, createOptions);
assert.deepEqual(replay.data, ticket);
assert.deepEqual(ownDetail.data.history.map(({ newStatus }) => newStatus), ["IN_PROGRESS", "IN_PROGRESS", "ACCEPTED"]);
for (const field of ["clientId", "technicianId", "email", "password"]) {
  assert.equal(Object.hasOwn(ownDetail.data, field), false);
}
console.log("OK: przyjęcie, zmiana statusu i wycena widoczna dla właściciela");

const { json: staff } = await request(adminStaff, { cookie: admin });
const technicianId = staff.data.find(({ email }) => email === "technik@pcmaker.local")?.id;
const adminId = staff.data.find(({ email }) => email === "admin@pcmaker.local")?.id;
assert.ok(technicianId && adminId, "Brak lokalnych pracowników na liście administratora.");
const { json: { data: newTicket } } = await request(tickets, { ...createOptions, cookie: otherClient, status: 201 });
assert.notEqual(newTicket.id, ticket.id);
const newPath = `${tickets}/${newTicket.id}`;
await request(`${newPath}/assignment`, {
  cookie: admin, method: "PATCH", body: { technicianId, expectedUpdatedAt: null },
});
const { json: assigned } = await request(newPath, { cookie: technician });
assert.equal(assigned.data.status, "ACCEPTED");

const assignment = { technicianId: adminId, expectedUpdatedAt: ownDetail.data.updatedAt };
await request(`${path}/assignment`, { cookie: technician, method: "PATCH", body: assignment, status: 403 });
await request(`${path}/assignment`, { cookie: admin, method: "PATCH", body: assignment });
await request(path, { cookie: technician, status: 404 });
assert.deepEqual(await listTicket(staffTickets, ticket.ticketNumber, technician, "assigned"), []);
assertSummary(await listTicket(staffTickets, ticket.ticketNumber, admin, "assigned"), ticket.id);
const { json: transferred } = await request(path, { cookie: owner });
assert.equal(transferred.data.status, "IN_PROGRESS");
assert.equal(transferred.data.estimatedCost, 120.5);
assert.equal(transferred.data.history.length, 4);
console.log("OK: przydzielenie, przekazanie i aktualizacja widoczności. Zgłoszenia testowe:", ticket.ticketNumber, newTicket.ticketNumber);
