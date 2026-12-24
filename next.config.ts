import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Venue photos in the preview catalog (see src/lib/venue-photos.ts).
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" }],
  },
};

export default nextConfig;
