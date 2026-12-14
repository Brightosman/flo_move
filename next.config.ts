import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "floremoval\\.com" }],
        destination: "https://www.floremoval.com/:path*",
        permanent: true,
      },
    ];
  },
  serverExternalPackages: ["@libsql/client", "libsql"],
};

export default nextConfig;
