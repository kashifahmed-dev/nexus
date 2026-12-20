import type { NextConfig } from "next";
const TUNNEL_URL = process.env.NEXT_PUBLIC_TUNNEL_FE_URL;
const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "192.168.31.116",
    ...(TUNNEL_URL ? [TUNNEL_URL] : []),
  ],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
