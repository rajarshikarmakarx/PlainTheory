import { withContentCollections } from "@content-collections/next";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    turbopackFileSystemCacheForDev: false,
    turbopackMemoryLimit: 512 * 1024 * 1024,
  },
};

// withContentCollections must be the outermost plugin
export default withContentCollections(nextConfig);
