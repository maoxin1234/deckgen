import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide Next.js's built-in dev tools overlay (Route / Bundler / Preferences).
  // It's framework UI (always English, dev-only) and not part of DeckGen.
  devIndicators: false,
};

export default nextConfig;
