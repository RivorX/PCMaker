import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SAVED_CONFIGURATION_REQUEST_BYTES,
  readConfigurationRequestValue,
  SavedConfigurationRequestError,
  validateSavedConfigurationInput,
} from "../src/lib/saved-configuration-validation.ts";

const timestamp = "2026-12-16T12:00:00.000Z";
const ownPart = (overrides = {}) => ({
  id: "own-memory-1",
  category: "memory",
  source: "own",
  name: "Moja pamięć",
  manufacturer: "",
  description: "",
  price: null,
  socket: "",
  memoryType: "DDR5",
  note: "",
  ...overrides,
});
const payload = (components, overrides = {}) => ({
  title: "Zestaw testowy",
  description: "Opis",
  components,
  ...overrides,
});
const catalogDataset = {
  source: "sample",
  components: [{
    id: "cpu-1",
    category: "cpu",
    name: "Procesor z katalogu",
    manufacturer: "Producent",
    model: "Model",
    description: "Opis z katalogu",
    specifications: { socket: "AM5" },
    performanceScore: null,
    price: 999.99,
    currency: "PLN",
    source: { kind: "sample", label: "Katalog", capturedAt: timestamp, url: null },
  }],
};

test("bounds request bytes while streaming even without Content-Length", async () => {
  let cancelled = false;
  const request = new Request("https://example.test/configurations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    duplex: "half",
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(MAX_SAVED_CONFIGURATION_REQUEST_BYTES + 1));
      },
      cancel() { cancelled = true; },
    }),
  });

  await assert.rejects(readConfigurationRequestValue(request), (error) => {
    assert.ok(error instanceof SavedConfigurationRequestError);
    assert.equal(error.status, 400);
    assert.match(error.message, /zbyt dużo danych/i);
    return true;
  });
  assert.equal(cancelled, true);
});

test("requires JSON media type and rejects malformed JSON", async () => {
  const wrongType = new Request("https://example.test/configurations", { method: "POST", body: "{}" });
  await assert.rejects(readConfigurationRequestValue(wrongType), /formacie JSON/i);

  const malformed = new Request("https://example.test/configurations", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: "{",
  });
  await assert.rejects(readConfigurationRequestValue(malformed), /Nieprawidłowe dane/i);
});

test("normalizes catalog parts from authoritative server data and ignores client prices", () => {
  const result = validateSavedConfigurationInput(payload([{
    id: "cpu-1",
    category: "cpu",
    source: "catalog",
    name: "Podmieniona nazwa",
    manufacturer: "Podmieniony producent",
    description: "Podmieniony opis",
    price: 0.01,
    socket: "LGA1700",
    memoryType: "DDR3",
    note: "",
  }]), catalogDataset);

  assert.equal(result.totalPrice, 999.99);
  assert.deepEqual(result.savedSnapshot.components[0], {
    id: "cpu-1",
    category: "cpu",
    name: "Procesor z katalogu",
    source: "catalog",
    socket: "AM5",
    memoryType: "",
    note: "",
    manufacturer: "Producent",
    description: "Opis z katalogu",
    price: 999.99,
  });
});

test("rejects stale catalog parts, category mismatches, and category duplication", () => {
  assert.throws(
    () => validateSavedConfigurationInput(payload([{ ...ownPart(), source: "catalog" }]), catalogDataset),
    (error) => error instanceof SavedConfigurationRequestError && error.status === 400 && /katalogu/i.test(error.message),
  );
  assert.throws(
    () => validateSavedConfigurationInput(payload([{ id: "cpu-1", category: "gpu", source: "catalog", name: "", socket: "", memoryType: "", note: "" }]), catalogDataset),
    /Kategoria/i,
  );
  assert.throws(
    () => validateSavedConfigurationInput(payload([ownPart(), ownPart({ id: "own-memory-2" })]), catalogDataset),
    /jedną część/i,
  );
  assert.throws(
    () => validateSavedConfigurationInput(payload([ownPart({ category: "other" })]), catalogDataset),
    /kategor/i,
  );
});

test("whitelists own component fields and always stores its price as null", () => {
  const result = validateSavedConfigurationInput(payload([ownPart({ price: 50_000, isPublic: true, userId: "another-user" })]));
  assert.equal(result.totalPrice, 0);
  assert.equal(result.savedSnapshot.components[0].price, null);
  assert.equal("isPublic" in result.savedSnapshot.components[0], false);
  assert.equal("userId" in result.savedSnapshot.components[0], false);
});

test("requires a current catalog when a saved component references one", () => {
  assert.throws(
    () => validateSavedConfigurationInput(payload([{ id: "cpu-1", category: "cpu", source: "catalog", name: "CPU", socket: "", memoryType: "", note: "" }])),
    (error) => error instanceof SavedConfigurationRequestError && error.status === 503,
  );
});

