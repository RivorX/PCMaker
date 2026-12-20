import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3 } from "three";
import { cpuStyle, gpuStyle, partThumbnail } from "../src/lib/pc-part-style.ts";
import { createPcCables } from "../src/lib/pc-preview-cables.ts";

test("CPU packages prefer socket data, including manually entered sockets", () => {
  assert.equal(cpuStyle({ name: "Ryzen 9 3900X" }), "am4");
  assert.equal(cpuStyle({ name: "AMD Ryzen 7 7800X3D" }), "am5");
  assert.equal(cpuStyle({ name: "Ryzen 7 7800X3D", socket: "AM4" }), "am4");
  assert.equal(cpuStyle({ name: "", socket: "AM 5", source: "own" }), "am5");
  assert.equal(cpuStyle({ name: "", socket: "LGA 1700", source: "own" }), "intel");
  assert.equal(cpuStyle({ name: "Ryzen 7 7840HS" }), "generic");
  assert.equal(cpuStyle({ name: "AMD Ryzen Threadripper 7980X" }), "generic");
});

test("card family follows the model, including third-party boards", () => {
  assert.equal(gpuStyle({ manufacturer: "MSI", name: "RTX 3050 8GB Ventus 2X OC" }), "geforce");
  assert.equal(gpuStyle({ manufacturer: "Sapphire", name: "Pulse RX7900 XT" }), "radeon");
  assert.equal(gpuStyle({ manufacturer: "ASRock", name: "Intel Arc B580" }), "arc");
  assert.equal(gpuStyle({ name: "Własna część", source: "own" }), "generic");
  assert.equal(partThumbnail("gpu"), "/models/pc/thumbnails/gpu.webp");
  assert.equal(partThumbnail("gpu", { name: "Radeon VII" }), "/models/pc/thumbnails/gpu-radeon.webp");
});

test("power leads stay within the chassis in two independently visible draws", () => {
  const cables = createPcCables();
  assert.deepEqual(cables.children.map((mesh) => mesh.name), ["gpu", "motherboard"]);
  const box = new Box3().setFromObject(cables);
  assert.ok(box.min.x >= -0.238 && box.max.x <= 0.238);
  assert.ok(box.min.y >= -0.246 && box.max.y <= 0.246);
  assert.ok(box.min.z >= -0.116 && box.max.z < 0.110);
  for (const mesh of cables.children) {
    assert.ok(mesh.isMesh && !Array.isArray(mesh.material));
    assert.ok(mesh.geometry.getAttribute("position").array.every(Number.isFinite));
  }
});

test("the compact grid has distinct WebP renders for each supported family", () => {
  for (const [category, models] of [
    ["cpu", ["Ryzen 5 5600", "Ryzen 7 7800X3D", "Intel Core i5"]],
    ["gpu", ["Radeon RX 7900", "RTX 4080", "Intel Arc A750"]],
  ]) {
    const renders = models.map((name) => {
      const path = partThumbnail(category, { name });
      const file = readFileSync(new URL("../public" + path, import.meta.url));
      assert.equal(file.toString("ascii", 8, 12), "WEBP");
      return file;
    });
    for (const [index, render] of renders.entries()) {
      assert.ok(renders.slice(index + 1).every((other) => !other.equals(render)));
    }
  }
});
