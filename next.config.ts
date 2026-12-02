import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones on the same home network load the dev server.
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
