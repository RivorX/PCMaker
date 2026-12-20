type Part = { name: string; manufacturer?: string; socket?: string; source?: string };
export type CpuStyle = "am4" | "am5" | "intel" | "generic";
export type GpuStyle = "radeon" | "geforce" | "arc" | "generic";
export type PcStyles = { cpu: CpuStyle; gpu: GpuStyle };

export function cpuStyle(part?: Part): CpuStyle {
  if (!part) return "generic";
  const socket = part.socket?.replace(/\s/g, "").toUpperCase() ?? "";
  if (/^(?:SOCKET)?AM5$/.test(socket)) return "am5";
  if (/^(?:SOCKET)?AM4$/.test(socket)) return "am4";
  if (/^LGA\d/.test(socket)) return "intel";
  if (part.source === "own") return "generic";
  const name = `${part.manufacturer ?? ""} ${part.name}`;
  if (/\bintel\b/i.test(name)) return "intel";
  // Avoid guessing the package of a mobile chip or a Threadripper.
  const desktop = /\bRyzen\s+[3579]\s+(\d)\d{3}(?:X3D|XT|X|G|GT|F|GE)?\b/i.exec(name);
  if (!desktop) return "generic";
  return /[789]/.test(desktop[1]) ? "am5" : /[1-5]/.test(desktop[1]) ? "am4" : "generic";
}

export function gpuStyle(part?: Part): GpuStyle {
  if (!part || part.source === "own") return "generic";
  const name = `${part.manufacturer ?? ""} ${part.name}`;
  if (/\b(?:Radeon|RX\s*\d)/i.test(name)) return "radeon";
  if (/\b(?:GeForce|[GR]TX\s*\d|GT\s*\d)/i.test(name)) return "geforce";
  if (/\bArc\b/i.test(name)) return "arc";
  return "generic";
}

export function partThumbnail(category: string, part?: Part) {
  const style = category === "cpu" ? cpuStyle(part) : category === "gpu" ? gpuStyle(part) : "generic";
  return `/models/pc/thumbnails/${category}${style === "generic" ? "" : "-" + style}.webp`;
}
