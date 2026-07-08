/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build de paginas estaticas de rotas pode ser pesado com centenas de KML.
  staticPageGenerationTimeout: 300,
};

module.exports = nextConfig;
