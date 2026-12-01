import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  distDir: process.env.PCMAKER_LOCAL === "true" ? ".next-local" : ".next",
};

export default nextConfig;
