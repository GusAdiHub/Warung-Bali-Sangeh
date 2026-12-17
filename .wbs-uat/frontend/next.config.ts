import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      {
        source: "/login",
        destination: "http://127.0.0.1:3100/dashboard",
        permanent: false,
      },
      {
        source: "/dashboard/:path*",
        has: [{ type: "host", value: "localhost" }],
        destination: "http://127.0.0.1:3100/dashboard/:path*",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination:
          (process.env.API_ORIGIN ?? "http://127.0.0.1:8000") +
          "/api/v1/:path*",
      },
    ];
  },
};
export default config;
