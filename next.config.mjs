const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "mxstmwphffkejrygngnk.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [70, 80],
  },
};

export default nextConfig;
