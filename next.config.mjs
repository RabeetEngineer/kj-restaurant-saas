/** @type {import('next').NextConfig} */
const buildTarget = process.env.BUILD_TARGET === 'android' ? 'android' : 'web';

const nextConfig = {
  ...(buildTarget === 'android' ? { output: 'export' } : {}),
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
