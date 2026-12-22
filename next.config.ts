import type { NextConfig } from "next";
import { LANG_COOKIE } from "./src/lib/i18n/dict";
import storefrontRedirects from "./storefront-redirects.json";

const withoutMalay = [{ type: "cookie", key: LANG_COOKIE, value: "ms" }] as const;

const storefrontDocument = "/storefront/index.html";
const storefrontRootAssets = [
  "catalog.js", "checkout.js", "shop.js", "storefront.css", "storefront.js", "styles.css",
];

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: storefrontDocument, missing: [...withoutMalay] },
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
      ...storefrontRedirects
        .filter(({ source }) => source !== "/")
        .map(({ destination, has, ...route }) => ({
          ...route,
          missing: [...withoutMalay],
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
