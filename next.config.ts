import type { NextConfig } from "next";
import { LANG_COOKIE } from "./src/lib/i18n/dict";
import storefrontRedirects from "./storefront-redirects.json";

const malaysiaCookie = [{ type: "cookie" as const, key: LANG_COOKIE, value: "ms" }];

const storefrontDocument = "/storefront/index.html";
const storefrontRootAssets = [
  "catalog.js", "market.js", "checkout.js", "shop.js", "storefront.css", "storefront.js", "styles.css",
];

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: storefrontDocument },
        { source: "/assets/:path*", destination: "/storefront/assets/:path*" },
        ...storefrontRootAssets.map((file) => ({ source: `/${file}`, destination: `/storefront/${file}` })),
      ],
      afterFiles: [],
      fallback: [{ source: "/uploads/:filename", destination: "/api/storefront/image/:filename" }],
    };
  },
  async redirects() {
    return [
      { source: storefrontDocument, destination: "/", permanent: false },
      { source: "/storefront", destination: "/", permanent: false },
      { source: "/:purchase(cart|checkout)", destination: "/#collection", has: malaysiaCookie, permanent: false },
      ...storefrontRedirects
        .filter(({ source }) => source !== "/")
        .map(({ destination, has, ...route }) => ({
          ...route,
          destination: destination.replace(`${storefrontDocument}#`, "/#"),
          has: has?.map((condition) => ({ ...condition, type: "query" as const })),
        })),
    ];
  },
  // Classic dynamic rendering: shop pages read the database and cookies on every request.
  serverExternalPackages: ["@electric-sql/pglite", "exceljs"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    cpus: 2,
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
