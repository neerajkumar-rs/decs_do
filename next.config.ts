import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "192.168.137.1",
    "192.168.0.102"
  ]
};

export default nextConfig;
