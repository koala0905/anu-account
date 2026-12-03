import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["account.traefik.me"],
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "*.traefik.me",
      },
    ],
    dangerouslyAllowLocalIP: true,
  },
};

export default nextConfig;
