/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["tesseract.js", "msedge-tts"],
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
