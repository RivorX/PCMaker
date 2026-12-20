import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
const mm = ([x, y, z]: Point) => new THREE.Vector3(x / 1000, y / 1000, z / 1000);

/** Fixed socket and grommet positions measured on the fitted GLBs, in millimetres. */
export function createPcCables() {
  const root = new THREE.Group();
  root.name = "pc-sleeved-cables";
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.63, metalness: 0.08 });
  const circuit = (name: "gpu" | "motherboard") => {
    const pieces: THREE.BufferGeometry[] = [];
    const add = (geometry: THREE.BufferGeometry, hex: number) => {
      const color = new THREE.Color(hex);
      const n = geometry.getAttribute("position").count;
      const colors = new Float32Array(3 * n);
      for (let i = 0; i < n; i++) color.toArray(colors, 3 * i);
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      pieces.push(geometry);
    };
    const bundle = (route: Point[], axis: "x" | "y", count: number, clips: Point[]) => {
      // Offset the whole path so parallel strands stay ordered through tight bends.
      const pitch = axis === "y" ? 0.0036 : 0.003;
      for (let i = 0; i < count; i++) {
        const path = route.map((p, index) => {
          const point = mm(p);
          const offset = (i - (count - 1) / 2) * pitch;
          if (index < 2 && axis === "x") point.z += offset;
          else point[axis] += offset;
          return point;
        });
        const curve = new THREE.CatmullRomCurve3(path);
        curve.arcLengthDivisions = 80;
        add(new THREE.TubeGeometry(curve, 36, pitch * 0.44, 5), i % 6 === 1 ? 0x13b4ae : i % 2 ? 0x303d48 : 0x151f2a);
      }
      const width = count * pitch + 0.002;
      for (const point of clips) {
        const clip = new THREE.BoxGeometry(axis === "x" ? width : 0.006, axis === "y" ? width : 0.005, 0.006);
        add(clip.translate(...mm(point).toArray()), 0x495c69);
      }
      const plug = new THREE.BoxGeometry(axis === "x" ? width : 0.012, axis === "y" ? width : 0.011, 0.012);
      add(plug.translate(...mm(route[route.length - 1]).toArray()), 0x18202a);
    };
    const finish = () => {
      const merged = mergeGeometries(pieces);
      if (!merged) throw new Error("Cannot merge cable harness");
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = name;
      root.add(mesh);
    };
    return { bundle, finish };
  };

  const gpu = circuit("gpu");
  for (const x of [-16, 5]) {
    const z = x < 0 ? 26 : 54;
    gpu.bundle([
      [-92, -185, z], [-65, -185, z], [x, -167, 54], [x, -139, 66],
      [x, -92, 82], [x, -25, 88], [x, 18, 83], [x, 42, 69], [x, 46, 52], [x, 46, 41],
    ], "x", 6, [[x, -92, 82], [x, -25, 88], [x, 46, 52]]);
  }
  gpu.finish();

  const board = circuit("motherboard");
  board.bundle([
    [-92, -185, -17], [-50, -185, -24], [24, -182, -67], [45, -135, -99],
    [45, 80, -99], [43, 138, -86], [43, 138, -43], [33, 138, -20],
    [14, 138, -19], [3, 138, -36], [3, 138, -60],
  ], "y", 12, [[43, 138, -43], [3, 138, -36]]);
  board.bundle([
    [-92, -166, -41], [-71, -166, -55], [-76, -130, -97], [-165, 128, -100],
    [-181, 220, -99], [-181, 235, -85], [-181, 235, -48], [-181, 224, -41], [-181, 220, -60],
  ], "x", 6, [[-181, 235, -69]]);
  board.finish();
  return root;
}
