import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @returns {import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  const backendUrl = (
    process.env.BACKEND_URL || (isDev ? "http://127.0.0.1:8000" : "")
  ).replace(/\/+$/, "");

  if (!backendUrl && process.env.VERCEL) {
    throw new Error("Set BACKEND_URL to the deployed FastAPI address.");
  }

  return {
    turbopack: {
      root: import.meta.dirname,
      rules: {
        "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
      },
    },
    // The browser only talks to this site, so the session cookie stays
    // first-party and no CORS setup is needed.
    rewrites() {
      return [
        {
          source: "/api/:path*",
          destination: `${backendUrl || "http://127.0.0.1:8000"}/api/:path*`,
        },
      ];
    },
  };
}
