/**
 * SATYAPAN — Next.js configuration.
 *
 * The app ships as a static export so it can be served from a sovereign
 * object store, an NIC static host, or GitHub Pages with no Node runtime.
 * That is a deliberate deployment constraint for a government tool: the
 * officer workbench is an authenticated SPA over a typed API, so there is
 * nothing to render on a server that the API does not already own.
 */
const repo = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: repo,
  assetPrefix: repo || undefined,
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
