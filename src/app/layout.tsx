import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#10243E",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "E-Survey Polri | Penilaian Kinerja Pelayanan Masyarakat",
  description:
    "Portal Survei Kepuasan Masyarakat (SKM) dan Persepsi Anti Korupsi (SPAK) untuk evaluasi kinerja unit pelayanan publik Polri.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "E-Survey Polri",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="antialiased bg-[#F5F7FA] text-[#111827]">{children}</body>
    </html>
  );
}
