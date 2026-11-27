import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.1.7", "192.168.*.*"],
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["exceljs", "jspdf", "jspdf-autotable", "qrcode"],
};

export default nextConfig;
