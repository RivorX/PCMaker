import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PcModelCategory } from "@/lib/pc-model-assets";

import type { CpuStyle as PcCpuVariant, GpuStyle as PcGpuVariant } from "@/lib/pc-part-style";

type AxisFrame = { u: THREE.Vector3; v: THREE.Vector3; n: THREE.Vector3 };
type ProjectedBounds = { minU: number; maxU: number; minV: number; maxV: number; minN: number; maxN: number };

const cpuBrandColors: Record<Exclude<PcCpuVariant, "generic">, { accent: string; ink: string; body: number }> = {
  am4: { accent: "#d45a31", ink: "#28231f", body: 0xb9b1a7 },
  am5: { accent: "#ee743d", ink: "#29221e", body: 0xc3b9ad },
  intel: { accent: "#168bc3", ink: "#1c2930", body: 0xbac6ca },
};

const gpuBrandColors: Record<Exclude<PcGpuVariant, "generic">, { accent: string; ink: string; label: string; sublabel: string }> = {
  radeon: { accent: "#ef493f", ink: "#f2ede7", label: "RADEON", sublabel: "AMD" },
  geforce: { accent: "#88ca43", ink: "#edf1e8", label: "GEFORCE", sublabel: "NVIDIA" },
  arc: { accent: "#54bce4", ink: "#e9f4f7", label: "INTEL ARC", sublabel: "GRAPHICS" },
};

function normalizedName(object: THREE.Object3D): string {
  return object.name.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

function findMesh(root: THREE.Object3D, pattern: RegExp): THREE.Mesh | null {
  let match: THREE.Mesh | null = null;
  root.traverse((object) => {
    pattern.lastIndex = 0;
    const mesh = object as THREE.Mesh;
    if (!match && mesh.isMesh && pattern.test(normalizedName(object))) match = mesh;
  });
  return match;
}

function makeObjectToGroupMatrix(object: THREE.Object3D, group: THREE.Group): THREE.Matrix4 {
  group.updateWorldMatrix(true, true);
  object.updateWorldMatrix(true, false);
  return group.matrixWorld.clone().invert().multiply(object.matrixWorld);
}

function localMeshBounds(mesh: THREE.Mesh, group: THREE.Group): THREE.Box3 {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const source = mesh.geometry.boundingBox;
  if (!source) return new THREE.Box3();
  const matrix = makeObjectToGroupMatrix(mesh, group);
  const bounds = new THREE.Box3().makeEmpty();
  for (let corner = 0; corner < 8; corner += 1) {
    bounds.expandByPoint(new THREE.Vector3(
      corner & 1 ? source.max.x : source.min.x,
      corner & 2 ? source.max.y : source.min.y,
      corner & 4 ? source.max.z : source.min.z,
    ).applyMatrix4(matrix));
  }
  return bounds;
}

function axisInGroup(mesh: THREE.Mesh, group: THREE.Group, direction: THREE.Vector3): THREE.Vector3 {
  return direction.clone().transformDirection(makeObjectToGroupMatrix(mesh, group)).normalize();
}

function projectBounds(bounds: THREE.Box3, frame: AxisFrame): ProjectedBounds {
  const result: ProjectedBounds = {
    minU: Number.POSITIVE_INFINITY,
    maxU: Number.NEGATIVE_INFINITY,
    minV: Number.POSITIVE_INFINITY,
    maxV: Number.NEGATIVE_INFINITY,
    minN: Number.POSITIVE_INFINITY,
    maxN: Number.NEGATIVE_INFINITY,
  };
  for (let corner = 0; corner < 8; corner += 1) {
    const point = new THREE.Vector3(
      corner & 1 ? bounds.max.x : bounds.min.x,
      corner & 2 ? bounds.max.y : bounds.min.y,
      corner & 4 ? bounds.max.z : bounds.min.z,
    );
    const u = point.dot(frame.u);
    const v = point.dot(frame.v);
    const n = point.dot(frame.n);
    result.minU = Math.min(result.minU, u);
    result.maxU = Math.max(result.maxU, u);
    result.minV = Math.min(result.minV, v);
    result.maxV = Math.max(result.maxV, v);
    result.minN = Math.min(result.minN, n);
    result.maxN = Math.max(result.maxN, n);
  }
  return result;
}

function framePoint(frame: AxisFrame, u: number, v: number, n: number): THREE.Vector3 {
  return frame.u.clone().multiplyScalar(u)
    .addScaledVector(frame.v, v)
    .addScaledVector(frame.n, n);
}

function setCategory(object: THREE.Object3D, category: PcModelCategory): void {
  object.userData.category = category;
  object.traverse((child) => { child.userData.category = category; });
}

function makeCanvasTexture(draw: (context: CanvasRenderingContext2D, width: number, height: number) => void, width: number, height: number): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

function addChamferedRect(shape: THREE.Shape, width: number, height: number, chamfer: number): void {
  const x = width / 2;
  const y = height / 2;
  const c = Math.max(0, Math.min(chamfer, x * 0.45, y * 0.45));
  shape.moveTo(-x + c, -y);
  shape.lineTo(x - c, -y);
  shape.lineTo(x, -y + c);
  shape.lineTo(x, y - c);
  shape.lineTo(x - c, y);
  shape.lineTo(-x + c, y);
  shape.lineTo(-x, y - c);
  shape.lineTo(-x, -y + c);
  shape.closePath();
}

function addAm5Notches(shape: THREE.Shape, width: number, height: number, notch: number): void {
  // Two recessed bays per edge leave the characteristic eight AM5 tabs.
  const half = Math.min(width, height) / 2;
  for (let side = 0; side < 4; side++) {
    const edge = (x: number, y: number) => {
      const p = new THREE.Vector2(x, y).rotateAround(new THREE.Vector2(), side * Math.PI / 2);
      if (side === 0 && x === -half) shape.moveTo(p.x, p.y);
      else shape.lineTo(p.x, p.y);
    };
    edge(-half, -half);
    for (const center of [-half * 0.52, half * 0.52]) {
      edge(center - notch * 1.65, -half);
      edge(center - notch * 1.45, -half + notch * 1.5);
      edge(center + notch * 1.45, -half + notch * 1.5);
      edge(center + notch * 1.65, -half);
    }
  }
  shape.closePath();
}

function drawCpuEngraving(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  variant: Exclude<PcCpuVariant, "generic">,
): void {
  const colors = cpuBrandColors[variant];
  const brand = variant === "intel" ? "intel" : "AMD";
  const family = variant === "intel" ? "CORE" : "RYZEN";
  context.fillStyle = colors.accent;
  context.fillRect(width * 0.07, height * 0.13, width * 0.025, height * 0.74);
  context.fillStyle = colors.ink;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.font = "700 98px Arial, sans-serif";
  context.fillText(brand, width * 0.15, height * 0.32);
  context.font = "700 52px Arial, sans-serif";
  context.fillText(family, width * 0.15, height * 0.64);
  context.font = "600 18px Arial, sans-serif";
  context.fillStyle = "#536069";
  context.fillText(variant === "am4" ? "SOCKET AM4  /  AM4-PGA" : variant === "am5" ? "SOCKET AM5  /  LGA1718" : "LGA  /  DESKTOP", width * 0.15, height * 0.84);
  context.fillStyle = colors.accent;
  context.fillRect(width * 0.75, height * 0.83, width * 0.17, height * 0.035);
}

function makeCpuVariant(
  group: THREE.Group,
  heatSpreader: THREE.Mesh,
  variant: Exclude<PcCpuVariant, "generic">,
  inverse: THREE.Quaternion,
): THREE.Group {
  // The GLB has a baked 14-degree skew. The mechanical layout already
  // compensates for it, so align the cap to the assembled socket axes.
  const source = localMeshBounds(heatSpreader, group);
  const width = variant === "intel" ? 0.039 : 0.033;
  const height = 0.033;
  const depth = 0.0024;
  const chamfer = Math.min(width, height) * (variant === "intel" ? 0.075 : 0.025);
  const shape = new THREE.Shape();
  if (variant === "am5") addAm5Notches(shape, width, height, Math.min(width, height) * 0.055);
  else addChamferedRect(shape, width, height, chamfer);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelThickness: Math.min(width, height) * 0.012,
    bevelSize: Math.min(width, height) * 0.012,
    bevelOffset: -Math.min(width, height) * 0.01,
    curveSegments: 1,
    steps: 1,
  });
  geometry.computeVertexNormals();

  const root = new THREE.Group();
  root.name = `CPU ${variant.toUpperCase()} package detail`;
  root.quaternion.copy(inverse);
  source.getCenter(root.position);
  root.position.z = source.max.z - depth - 0.0004;

  const colors = cpuBrandColors[variant];
  const capMaterial = new THREE.MeshStandardMaterial({
    name: `Engraved ${variant.toUpperCase()} heat spreader`,
    color: colors.body,
    metalness: 0.44,
    roughness: 0.42,
  });
  const cap = new THREE.Mesh(geometry, capMaterial);
  cap.name = `CPU ${variant.toUpperCase()} heat spreader`;
  cap.castShadow = true;
  cap.receiveShadow = true;
  root.add(cap);

  const texture = makeCanvasTexture((context, textureWidth, textureHeight) => drawCpuEngraving(context, textureWidth, textureHeight, variant), 512, 320);
  if (texture) {
    const faceWidth = width * 0.76;
    const faceHeight = height * 0.58;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(faceWidth, faceHeight),
      new THREE.MeshStandardMaterial({
        name: `${variant.toUpperCase()} package laser engraving`,
        color: 0xffffff,
        map: texture,
        transparent: true,
        depthWrite: false,
        metalness: 0.18,
        roughness: 0.58,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    face.name = `CPU ${variant.toUpperCase()} readable engraving`;
    face.position.set(0, 0, depth + 0.00043);
    root.add(face);
  }

  setCategory(root, "cpu");
  return root;
}

function drawGpuBadge(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  variant: Exclude<PcGpuVariant, "generic">,
): void {
  const colors = gpuBrandColors[variant];
  const radius = Math.max(5, height * 0.12);
  context.clearRect(0, 0, width, height);
  context.beginPath();
  context.roundRect(width * 0.035, height * 0.12, width * 0.93, height * 0.76, radius);
  context.fillStyle = "rgba(13,20,27,0.9)";
  context.fill();
  context.fillStyle = colors.accent;
  context.fillRect(width * 0.06, height * 0.24, width * 0.018, height * 0.52);
  context.textBaseline = "middle";
  context.textAlign = "left";
  context.fillStyle = colors.ink;
  context.font = `700 ${Math.round(height * 0.43)}px Arial, sans-serif`;
  context.fillText(colors.label, width * 0.105, height * 0.42);
  context.fillStyle = colors.accent;
  context.font = `600 ${Math.round(height * 0.14)}px Arial, sans-serif`;
  context.fillText(colors.sublabel, width * 0.108, height * 0.7);
  context.fillStyle = colors.accent;
  context.fillRect(width * 0.78, height * 0.25, width * 0.13, Math.max(2, height * 0.035));
  context.fillRect(width * 0.83, height * 0.34, width * 0.08, Math.max(2, height * 0.025));
}

function makeGpuVariant(
  group: THREE.Group,
  shroud: THREE.Mesh,
  variant: Exclude<PcGpuVariant, "generic">,
): THREE.Group {
  const variantRoot = new THREE.Group();
  variantRoot.name = `GPU ${gpuBrandColors[variant].label} shroud treatment`;

  const ringParts: THREE.BufferGeometry[] = [];
  for (let fanIndex = 1; fanIndex <= 3; fanIndex += 1) {
    const blades = findMesh(group, new RegExp(`^Fan ${fanIndex} blades$`, "i"));
    const hub = findMesh(group, new RegExp("^Fan " + fanIndex + " hub(?: 1)?$", "i"));
    if (!blades || !hub) continue;
    const frame: AxisFrame = {
      u: axisInGroup(blades, group, new THREE.Vector3(1, 0, 0)),
      v: axisInGroup(blades, group, new THREE.Vector3(0, 0, 1)),
      n: axisInGroup(blades, group, new THREE.Vector3(0, 1, 0)),
    };
    const fanBounds = localMeshBounds(blades, group);
    const hubBounds = localMeshBounds(hub, group);
    const fanProjected = projectBounds(fanBounds, frame);
    const hubProjected = projectBounds(hubBounds, frame);
    const radius = Math.min(fanProjected.maxU - fanProjected.minU, fanProjected.maxV - fanProjected.minV) * 0.475;
    if (!Number.isFinite(radius) || radius <= 0) continue;
    const centerU = (hubProjected.minU + hubProjected.maxU) / 2;
    const centerV = (hubProjected.minV + hubProjected.maxV) / 2;
    const centerN = fanProjected.maxN + Math.max(0.000025, radius * 0.006);
    const ring = new THREE.TorusGeometry(radius, radius * 0.04, 5, variant === "geforce" ? 12 : 40,
      variant === "arc" ? Math.PI * 1.77 : Math.PI * 2);
    const transform = new THREE.Matrix4().makeBasis(frame.u, frame.v, frame.n);
    transform.setPosition(framePoint(frame, centerU, centerV, centerN));
    ring.applyMatrix4(transform);
    ringParts.push(ring);
  }

  if (ringParts.length > 0) {
    const rings = mergeGeometries(ringParts, false);
    for (const part of ringParts) part.dispose();
    if (rings) {
      rings.computeBoundingBox();
      rings.computeBoundingSphere();
      const accentColor = new THREE.Color(gpuBrandColors[variant].accent);
      const ringMaterial = new THREE.MeshStandardMaterial({
        name: `${gpuBrandColors[variant].label} fan-ring anodising`,
        color: accentColor,
        emissive: accentColor.clone().multiplyScalar(0.12),
        emissiveIntensity: 0.2,
        metalness: 0.28,
        roughness: 0.46,
      });
      const fanRings = new THREE.Mesh(rings, ringMaterial);
      fanRings.name = `GPU ${gpuBrandColors[variant].label} three fan rings`;
      fanRings.castShadow = false;
      fanRings.receiveShadow = true;
      variantRoot.add(fanRings);
    }
  }

  const bounds = localMeshBounds(shroud, group);
  const frame: AxisFrame = {
    u: axisInGroup(shroud, group, new THREE.Vector3(1, 0, 0)),
    v: axisInGroup(shroud, group, new THREE.Vector3(0, -1, 0)),
    n: axisInGroup(shroud, group, new THREE.Vector3(0, 0, 1)),
  };
  const projected = projectBounds(bounds, frame);
  const width = projected.maxU - projected.minU;
  const height = projected.maxV - projected.minV;
  if (width > 0 && height > 0) {
    const badgeTexture = makeCanvasTexture((context, textureWidth, textureHeight) => drawGpuBadge(context, textureWidth, textureHeight, variant), 768, 160);
    if (badgeTexture) {
      const badgeWidth = width * 0.41;
      const badgeHeight = height * 0.72;
      const badgeMaterial = new THREE.MeshStandardMaterial({
        name: `${gpuBrandColors[variant].label} shroud engraving`,
        map: badgeTexture,
        transparent: true,
        alphaTest: 0.025,
        metalness: 0.12,
        roughness: 0.7,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(badgeWidth, badgeHeight), badgeMaterial);
      badge.name = `GPU ${gpuBrandColors[variant].label} readable side badge`;
      badge.position.copy(framePoint(
        frame,
        projected.minU + width * 0.29,
        (projected.minV + projected.maxV) / 2,
        projected.maxN + Math.max(0.000025, width * 0.00012),
      ));
      badge.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.u, frame.v, frame.n));
      variantRoot.add(badge);
    }
  }

  setCategory(variantRoot, "gpu");
  return variantRoot;
}

/** Swap only the original heat spreader, preserving the substrate and contacts. */
export function createPcVariants(groups: Map<PcModelCategory, THREE.Group>) {
  const cpu = groups.get("cpu")!;
  const gpu = groups.get("gpu")!;
  const spreader = findMesh(cpu, /^Integrated heat spreader$/i);
  const shroud = findMesh(gpu, /^Shroud(?: 1)?$/i);
  const cpuDetails = new Map<PcCpuVariant, THREE.Group>();
  const gpuDetails = new Map<PcGpuVariant, THREE.Group>();
  // Capture the assembled orientation before the slider moves the parts.
  const orientation = cpu.quaternion.clone().invert();
  return (processor: PcCpuVariant, card: PcGpuVariant) => {
    if (spreader) {
      if (processor !== "generic" && !cpuDetails.has(processor)) {
        const detail = makeCpuVariant(cpu, spreader, processor, orientation);
        cpu.add(detail);
        cpuDetails.set(processor, detail);
      }
      spreader.visible = processor === "generic";
      for (const [style, detail] of cpuDetails) detail.visible = processor === style;
    }
    if (shroud) {
      if (card !== "generic" && !gpuDetails.has(card)) {
        const detail = makeGpuVariant(gpu, shroud, card);
        gpu.add(detail);
        gpuDetails.set(card, detail);
      }
      for (const [style, detail] of gpuDetails) detail.visible = card === style;
    }
  };
}
