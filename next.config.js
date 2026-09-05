/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/keyauth-api',
        destination: 'https://keyauth.win/api/1.2/',
      },
    ];
  },
};

module.exports = nextConfig;
