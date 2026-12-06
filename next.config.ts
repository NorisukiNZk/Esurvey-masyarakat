import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.1.7", "192.168.*.*"],
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["exceljs", "jspdf", "jspdf-autotable", "qrcode"],
  async redirects() {
    return [
      { source: "/admin/login", destination: "/admin/masuk", permanent: false },
      { source: "/admin/reports", destination: "/admin/laporan", permanent: false },
      { source: "/admin/units", destination: "/admin/unit-layanan", permanent: false },
      {
        source: "/admin/units/:id/poster",
        destination: "/admin/unit-layanan/:id/poster",
        permanent: false,
      },
      { source: "/admin/surveys", destination: "/admin/kuesioner", permanent: false },
      { source: "/admin/periods", destination: "/admin/periode", permanent: false },
      { source: "/admin/responses", destination: "/admin/responden", permanent: false },
      { source: "/admin/follow-ups", destination: "/admin/tindak-lanjut", permanent: false },
      { source: "/admin/users", destination: "/admin/pengguna", permanent: false },
      { source: "/admin/audit-logs", destination: "/admin/log-aktivitas", permanent: false },
      { source: "/admin/settings", destination: "/admin/pengaturan", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
