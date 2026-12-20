import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image (deploy/Dockerfile).
  output: "standalone",
};

export default nextConfig;
