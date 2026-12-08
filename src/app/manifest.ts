import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "E-Survey Polri | Penilaian Kinerja Pelayanan Masyarakat",
    short_name: "E-Survey Polri",
    description:
      "Portal Survei Kepuasan Masyarakat (SKM) dan Persepsi Anti Korupsi (SPAK) Polri untuk ponsel warga dan tablet loket Kiosk.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#F5F7FA",
    theme_color: "#10243E",
    lang: "id",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
