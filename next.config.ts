import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets other devices on the home network (e.g. a phone) use the dev server at this
  // Mac's address. Only affects `next dev`. Update it if the Mac's address changes.
  allowedDevOrigins: ["10.0.0.93"],
  /* config options here */
  cacheComponents: true,
  // Profile photos, from the Supabase "avatars" bucket.
  images: {
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL ? [new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/**`)] : [],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
