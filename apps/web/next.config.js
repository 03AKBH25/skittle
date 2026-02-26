/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    webpack: (config) => {
        config.resolve.alias['@skittle/shared'] = require('path').resolve(
            __dirname, '../../packages/shared/src/index.ts'
        );
        return config;
    },
};

module.exports = nextConfig;
