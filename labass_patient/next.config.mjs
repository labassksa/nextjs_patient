import { withSentryConfig } from '@sentry/nextjs';
// @ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  images: {
    domains: ['storage.googleapis.com'],
  },
  transpilePackages: ['@livekit/components-react', '@livekit/components-styles'],
  async redirects() {
    return [
      // Women's health is not ready yet: its bundles pages send visitors home.
      // Remove these (and WOMENS_HEALTH_ENABLED in the landing page) to bring it back.
      { source: '/womensHealth', destination: '/', permanent: false },
      { source: '/womensHealth/:path*', destination: '/', permanent: false },
    ];
  },
  async rewrites() {
    return [
      // Labass.ai marketing site — static export served from public/ai/.
      { source: '/ai', destination: '/ai/index.html' },
      { source: '/ai/privacypolicy', destination: '/ai/privacypolicy.html' },
      { source: '/ai/termsofuse', destination: '/ai/termsofuse.html' },
      // The pages load the design runtime as a relative "./support.js", which
      // resolves to /support.js from /ai but /ai/support.js from the nested
      // pages. Point the root path at the single real copy.
      { source: '/support.js', destination: '/ai/support.js' },
      // TEMPORARY — Safe Browsing diagnostic. Remove once the flag is resolved.
      { source: '/ai-test', destination: '/ai-test.html' },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "labass",

  project: "javascript-nextjs",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});

// Temporarily disabled Sentry to avoid auth token issues
// export default withSentryConfig(nextConfig, {
// // For all available options, see:
// // https://www.npmjs.com/package/@sentry/webpack-plugin#options

// org: "labass",
// project: "javascript-nextjs",

// // Only print logs for uploading source maps in CI
// silent: !process.env.CI,

// // Completely disable the Sentry webpack plugin
// dryRun: true,

// // For all available options, see:
// // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

// // Upload a larger set of source maps for prettier stack traces (increases build time)
// widenClientFileUpload: true,

// // Uncomment to route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
// // This can increase your server load as well as your hosting bill.
// // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
// // side errors will fail.
// // tunnelRoute: "/monitoring",

// // Automatically tree-shake Sentry logger statements to reduce bundle size
// disableLogger: true,

// // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
// // See the following for more information:
// // https://docs.sentry.io/product/crons/
// // https://vercel.com/docs/cron-jobs
// automaticVercelMonitors: true,
// });
