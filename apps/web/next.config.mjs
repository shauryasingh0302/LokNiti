import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { nextRuntime }) => {
    if (nextRuntime === "edge") {
      config.ignoreWarnings = [
        { module: /node_modules\/jose\/dist\/webapi\/lib\/deflate\.js/ },
      ];
    }
    config.resolve.alias["@repo/database"] = path.resolve(
      __dirname,
      "../../packages/database/dist/index.js",
    );
    return config;
  },
  experimental: {
    serverComponentsExternalPackages: [
      "@prisma/client",
      "@prisma/adapter-pg",
      "pg",
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
