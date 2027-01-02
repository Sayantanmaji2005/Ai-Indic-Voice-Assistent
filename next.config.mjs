/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_BUILD_ID:
      process.env.VERCEL_GIT_COMMIT_SHA ||
      process.env.VERCEL_DEPLOYMENT_ID ||
      `indica-${Date.now().toString(36)}`,
  },
  serverExternalPackages: ["tesseract.js", "msedge-tts", "ws", "isomorphic-ws"],
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
