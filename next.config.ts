import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // On the main domain the home page is the product-page portfolio. It lives at /lab/product in this app;
  // this serves it at "/" for finnvangronsveld.be only, so the other domains keep their own home page.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", has: [{ type: "host", value: "(www\.)?finnvangronsveld\.be" }], destination: "/lab/product" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
