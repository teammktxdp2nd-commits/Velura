import "server-only";
import path from "node:path";

export const storefrontVideoDirectory = path.resolve(".data", "storefront-videos");
export const storefrontVideoName = /^[a-z0-9]+-[a-f0-9]{16}\.mp4$/;
