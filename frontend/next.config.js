/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  /* Enable compression */
  compress: true,
  /* Configure async redirects or rewrites if necessary */
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8080/api/:path*', // Default local dev redirect to FastAPI
      },
    ];
  },
};

module.exports = nextConfig;
