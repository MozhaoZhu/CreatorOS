import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep React's extra development checks enabled.
  reactStrictMode: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
