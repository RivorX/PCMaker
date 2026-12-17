import test from "node:test";
import assert from "node:assert/strict";
import {
  getCompatibilityChecks,
  getCompatibilityConflict,
  getConfigurationValidationError,
  isConfirmedCompatible,
  normalizeMemoryType,
  normalizeSocket,
  validateOwnPart,
} from "../src/lib/compatibility.ts";
import { configurationContentKey } from "../src/lib/saved-configurations.ts";

const part = (category, overrides = {}) => ({
  id: `${category}-1`,
  category,
  name: category,
  source: "catalog",
  socket: "",
  memoryType: "",
  note: "",
  ...overrides,
});

test("normalizes socket spacing and recognizes only exact DDR families", () => {
  assert.equal(normalizeSocket(" lga 1700 "), "LGA1700");
  assert.equal(normalizeSocket("AM5"), "AM5");
  assert.equal(normalizeSocket("LGA 2011-3"), "LGA2011-3");
  assert.equal(normalizeSocket("unknown"), null);
  assert.equal(normalizeSocket("Unknown 5"), null);
  assert.equal(normalizeSocket("Not specified AM5"), null);
  assert.equal(normalizeMemoryType("DDR5 UDIMM"), "DDR5");
  assert.equal(normalizeMemoryType("LPDDR5"), null);
  assert.equal(normalizeMemoryType("Unknown DDR5"), null);
  assert.equal(normalizeMemoryType("DDR4 / DDR5"), null);
});

test("checks CPU socket and motherboard memory independently", () => {
  const cpu = part("cpu", { socket: "LGA 1700" });
  const motherboard = part("motherboard", { socket: "LGA1700", memoryType: "DDR5" });
  const memory = part("memory", { memoryType: "DDR4" });
  const checks = getCompatibilityChecks([cpu, motherboard, memory]);
  assert.match(getConfigurationValidationError([cpu, motherboard, memory]), /DDR4/);
  assert.equal(getConfigurationValidationError([cpu, motherboard]), null);
  assert.equal(checks.find((check) => check.title === "Socket procesora")?.state, "compatible");
  assert.equal(checks.find((check) => check.title === "Typ pamięci RAM")?.state, "warning");
  const missingCpu = getCompatibilityChecks([motherboard, part("gpu")]);
  assert.equal(missingCpu.find((check) => check.title === "Socket procesora")?.state, "unknown");
  assert.equal(missingCpu.find((check) => check.title === "Typ pamięci RAM")?.state, "unknown");
  const ownCpu = getCompatibilityChecks([{ ...cpu, source: "own", socket: "AM5" }, motherboard, memory]);
  assert.equal(ownCpu.find((check) => check.title === "Socket procesora")?.state, "warning");
  assert.equal(ownCpu.find((check) => check.title === "Typ pamięci RAM")?.state, "warning");
});

test("blocks only confirmed conflicts involving a candidate category", () => {
  const cpu = part("cpu", { socket: "AM5" });
  const motherboard = part("motherboard", { socket: "LGA1700", memoryType: "DDR5" });
  const memory = part("memory", { memoryType: "DDR4" });
  assert.match(getCompatibilityConflict(cpu, [motherboard])?.detail ?? "", /LGA1700/);
  assert.match(getCompatibilityConflict(motherboard, [cpu])?.detail ?? "", /AM5/);
  assert.match(getCompatibilityConflict(memory, [motherboard])?.detail ?? "", /DDR5/);
  assert.match(getCompatibilityConflict(motherboard, [memory])?.detail ?? "", /DDR4/);
  assert.equal(getCompatibilityConflict(part("gpu"), [cpu, motherboard, memory]), null);
  assert.equal(getCompatibilityConflict(part("cpu", { socket: "unknown" }), [motherboard]), null);
  assert.match(getCompatibilityConflict(part("cpu", { source: "own", socket: "AM5" }), [motherboard])?.detail ?? "", /LGA1700/);
});

test("confirms candidates only when every present relevant relation is known and compatible", () => {
  const cpu = part("cpu", { id: "cpu-1", socket: "AM5" });
  const board = part("motherboard", { id: "board-1", socket: "AM5", memoryType: "DDR5" });
  const ram = part("memory", { id: "ram-1", memoryType: "DDR5" });
  assert.equal(isConfirmedCompatible(cpu, [board]), true);
  assert.equal(isConfirmedCompatible(ram, [board]), true);
  assert.equal(isConfirmedCompatible(board, [cpu, ram]), true);
  assert.equal(isConfirmedCompatible(cpu, [part("gpu")]), false);
  assert.equal(isConfirmedCompatible(part("gpu"), [board]), false);
  assert.equal(isConfirmedCompatible(cpu, [part("motherboard", { socket: "" })]), false);
  assert.equal(isConfirmedCompatible(board, [cpu, ram, part("memory", { id: "ram-2", memoryType: "" })]), false);
  assert.equal(isConfirmedCompatible(cpu, [cpu, board]), true);
});

test("validates own fields, preserves legacy unknowns, and includes normalized fields in dirty keys", () => {
  assert.equal(validateOwnPart(part("cpu", { source: "own", socket: "LGA 1700" })).valid, true);
  assert.equal(validateOwnPart(part("motherboard", { source: "own", socket: "AM5", memoryType: "DDR5" })).valid, true);
  assert.equal(validateOwnPart(part("memory", { source: "own", memoryType: "LPDDR5" })).valid, false);
  const legacyOwn = part("cpu", { source: "own", socket: "" });
  assert.match(getConfigurationValidationError([legacyOwn]) ?? "", /socket/i);
  assert.equal(getCompatibilityChecks([legacyOwn]).find((check) => check.title === "Socket procesora")?.state, "unknown");
  const base = { title: "Mój zestaw", components: [part("cpu", { source: "own", socket: "AM5" })] };
  const changed = { ...base, components: [{ ...base.components[0], socket: "LGA1700" }] };
  assert.notEqual(configurationContentKey(base), configurationContentKey(changed));
});

