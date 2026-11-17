/** @type {import('next').NextConfig} */
const isProdBuild = process.env.NODE_ENV === 'production';

const nextConfig = {
  ...(isProdBuild ? { output: 'export' } : {}),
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
