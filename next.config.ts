import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only the Docker image uses the standalone server; `npm start` does not support it.
  output: process.env.DOCKER_BUILD === "true" ? "standalone" : undefined,
};

export default nextConfig;
