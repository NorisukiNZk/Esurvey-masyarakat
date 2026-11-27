import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SKM_QUESTIONS = [
  {
    elementCode: "U1",
    elementName: "Persyaratan",
    questionText:
      "Bagaimana pendapat Saudara tentang kesesuaian persyaratan pelayanan dengan jenis pelayanannya?",
    option1Label: "Tidak Sesuai",
    option2Label: "Kurang Sesuai",
    option3Label: "Sesuai",
    option4Label: "Sangat Sesuai",
    sortOrder: 1,
  },
  {
    elementCode: "U2",
    elementName: "Sistem, Mekanisme, dan Prosedur",
    questionText:
      "Bagaimana pemahaman Saudara tentang kemudahan prosedur pelayanan di unit ini?",
    option1Label: "Tidak Mudah",
    option2Label: "Kurang Mudah",
    option3Label: "Mudah",
    option4Label: "Sangat Mudah",
    sortOrder: 2,
  },
  {
    elementCode: "U3",
    elementName: "Waktu Penyelesaian",
    questionText:
      "Bagaimana pendapat Saudara tentang kecepatan waktu dalam memberikan pelayanan?",
    option1Label: "Tidak Cepat",
    option2Label: "Kurang Cepat",
    option3Label: "Cepat",
    option4Label: "Sangat Cepat",
    sortOrder: 3,
  },
  {
    elementCode: "U4",
    elementName: "Biaya / Tarif",
    questionText:
      "Bagaimana pendapat Saudara tentang kewajaran biaya atau tarif dalam pelayanan?",
    option1Label: "Sangat Mahal",
    option2Label: "Cukup Mahal",
    option3Label: "Murah / Sesuai PNBP",
    option4Label: "Gratis / Sangat Wajar",
    sortOrder: 4,
  },
  {
    elementCode: "U5",
    elementName: "Produk Spesifikasi Jenis Pelayanan",
    questionText:
      "Bagaimana pendapat Saudara tentang kesesuaian produk pelayanan antara yang tercantum dalam standar pelayanan dengan hasil yang diberikan?",
    option1Label: "Tidak Sesuai",
    option2Label: "Kurang Sesuai",
    option3Label: "Sesuai",
    option4Label: "Sangat Sesuai",
    sortOrder: 5,
  },
  {
    elementCode: "U6",
    elementName: "Kompetensi Pelaksana",
    questionText:
      "Bagaimana pendapat Saudara tentang kompetensi atau kemampuan petugas dalam pelayanan?",
    option1Label: "Tidak Kompeten",
    option2Label: "Kurang Kompeten",
    option3Label: "Kompeten",
    option4Label: "Sangat Kompeten",
    sortOrder: 6,
  },
  {
    elementCode: "U7",
    elementName: "Perilaku Pelaksana",
    questionText:
      "Bagaimana pendapat Saudara tentang perilaku petugas dalam pelayanan terkait kesopanan dan keramahan?",
    option1Label: "Tidak Sopan dan Ramah",
    option2Label: "Kurang Sopan dan Ramah",
    option3Label: "Sopan dan Ramah",
    option4Label: "Sangat Sopan dan Ramah",
    sortOrder: 7,
  },
  {
    elementCode: "U8",
    elementName: "Penanganan Pengaduan, Saran, dan Masukan",
    questionText:
      "Bagaimana pendapat Saudara tentang kualitas penanganan pengaduan, saran, dan masukan pengguna layanan?",
    option1Label: "Tidak Ada",
    option2Label: "Ada Tetapi Tidak Berfungsi",
    option3Label: "Berfungsi Kurang Maksimal",
    option4Label: "Dikelola Dengan Baik",
    sortOrder: 8,
  },
  {
    elementCode: "U9",
    elementName: "Sarana dan Prasarana",
    questionText:
      "Bagaimana pendapat Saudara tentang kualitas sarana dan prasarana pendukung pelayanan?",
    option1Label: "Buruk",
    option2Label: "Cukup",
    option3Label: "Baik",
    option4Label: "Sangat Baik",
    sortOrder: 9,
  },
];

const SPAK_QUESTIONS = [
  {
    elementCode: "A1",
    elementName: "Ketiadaan Diskriminasi Pelayanan",
    questionText:
      "Apakah petugas memberikan pelayanan secara adil tanpa membedakan status sosial, hubungan kekerabatan, atau golongan?",
    option1Label: "Sangat Tidak Setuju",
    option2Label: "Tidak Setuju",
    option3Label: "Setuju",
    option4Label: "Sangat Setuju",
    sortOrder: 1,
  },
  {
    elementCode: "A2",
    elementName: "Ketiadaan Praktik Percaloan",
    questionText:
      "Apakah layanan di unit ini bebas dari percaloan atau perantara tidak resmi?",
    option1Label: "Sangat Tidak Setuju",
    option2Label: "Tidak Setuju",
    option3Label: "Setuju",
    option4Label: "Sangat Setuju",
    sortOrder: 2,
  },
  {
    elementCode: "A3",
    elementName: "Ketiadaan Pungutan Liar",
    questionText:
      "Apakah petugas tidak meminta biaya tambahan di luar ketentuan resmi PNBP/peraturan yang berlaku?",
    option1Label: "Sangat Tidak Setuju",
    option2Label: "Tidak Setuju",
    option3Label: "Setuju",
    option4Label: "Sangat Setuju",
    sortOrder: 3,
  },
  {
    elementCode: "A4",
    elementName: "Ketiadaan Imbalan / Gratifikasi",
    questionText:
      "Apakah petugas menolak pemberian hadiah, tips, atau imbalan dalam bentuk apa pun setelah melayani?",
    option1Label: "Sangat Tidak Setuju",
    option2Label: "Tidak Setuju",
    option3Label: "Setuju",
    option4Label: "Sangat Setuju",
    sortOrder: 4,
  },
  {
    elementCode: "A5",
    elementName: "Transparansi Prosedur dan Tarif",
    questionText:
      "Apakah informasi alur, waktu penyelesaian, dan biaya resmi dipublikasikan secara terbuka di ruang layanan?",
    option1Label: "Sangat Tidak Setuju",
    option2Label: "Tidak Setuju",
    option3Label: "Setuju",
    option4Label: "Sangat Setuju",
    sortOrder: 5,
  },
];

const DEFAULT_UNITS = [
  {
    code: "SIM",
    slug: "satpas-sim",
    name: "Satpas SIM",
    description: "Penerbitan SIM baru, perpanjangan, dan peningkatan golongan SIM.",
    location: "Gedung Satpas Lantai 1",
    sortOrder: 1,
  },
  {
    code: "SKCK",
    slug: "skck",
    name: "Pelayanan SKCK",
    description: "Penerbitan dan perpanjangan Surat Keterangan Catatan Kepolisian.",
    location: "Loket Intelkam Gedung Pelayanan Terpadu",
    sortOrder: 2,
  },
  {
    code: "SPKT",
    slug: "spkt",
    name: "SPKT (Pelayanan Terpadu)",
    description: "Penerimaan laporan polisi, surat kehilangan, dan informasi pelayanan.",
    location: "Lobi Utama Sentra Pelayanan Kepolisian Terpadu",
    sortOrder: 3,
  },
  {
    code: "RESKRIM",
    slug: "reskrim",
    name: "Pelayanan Reskrim",
    description: "Konsultasi pengaduan tindak pidana dan informasi perkembangan perkara (SP2HP).",
    location: "Gedung Satreskrim Lantai 1",
    sortOrder: 4,
  },
  {
    code: "LANTAS",
    slug: "lantas",
    name: "Samsat / Lantas",
    description: "Pelayanan STNK, BPKB, tilang, dan penanganan laporan kecelakaan lalu lintas.",
    location: "Loket Satlantas",
    sortOrder: 5,
  },
];

// PRNG deterministik agar seed simulasi selalu konsisten
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

async function seedMaster() {
  await prisma.satkerSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      namaSatker: "Polres [Nama Wilayah]",
      alamat: "Jl. Bhayangkara No. 1, [Kota/Kabupaten]",
      telepon: "(0000) 000000",
      email: "pelayanan@polres.example.go.id",
      kopBaris1: "KEPOLISIAN NEGARA REPUBLIK INDONESIA",
      kopBaris2: "DAERAH [NAMA POLDA] - RESOR [NAMA WILAYAH]",
      namaPimpinan: "[NAMA KAPOLRES]",
      pangkatNrpPimpinan: "AKBP NRP 00000000",
      jabatanPimpinan: "KEPALA KEPOLISIAN RESOR [NAMA WILAYAH]",
    },
  });

  const adminPass = await bcrypt.hash("AdminPolri#2026", 10);
  const operatorPass = await bcrypt.hash("Operator#2026", 10);
  const pimpinanPass = await bcrypt.hash("Pimpinan#2026", 10);

  const users = [
    { name: "Super Administrator", username: "superadmin", passwordHash: adminPass, role: "SUPER_ADMIN" },
    { name: "Operator Bagian RBP", username: "operator", passwordHash: operatorPass, role: "OPERATOR" },
    { name: "Pimpinan Satker", username: "pimpinan", passwordHash: pimpinanPass, role: "PIMPINAN" },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: u,
    });
  }

  for (const unit of DEFAULT_UNITS) {
    await prisma.serviceUnit.upsert({
      where: { code: unit.code },
      update: {},
      create: unit,
    });
  }

  // Periode tahun 2026 (TW I - TW IV)
  const periods = [
    {
      name: "Triwulan I 2026",
      periodType: "TRIWULAN",
      year: 2026,
      quarter: 1,
      startDate: new Date("2026-01-01T00:00:00.000Z"),
      endDate: new Date("2026-03-31T23:59:59.999Z"),
      targetRespondents: 150,
      isActive: false,
    },
    {
      name: "Triwulan II 2026",
      periodType: "TRIWULAN",
      year: 2026,
      quarter: 2,
      startDate: new Date("2026-04-01T00:00:00.000Z"),
      endDate: new Date("2026-06-30T23:59:59.999Z"),
      targetRespondents: 150,
      isActive: false,
    },
    {
      name: "Triwulan III 2026",
      periodType: "TRIWULAN",
      year: 2026,
      quarter: 3,
      startDate: new Date("2026-07-01T00:00:00.000Z"),
      endDate: new Date("2026-09-30T23:59:59.999Z"),
      targetRespondents: 150,
      isActive: false,
    },
    {
      name: "Triwulan IV 2026",
      periodType: "TRIWULAN",
      year: 2026,
      quarter: 4,
      startDate: new Date("2026-10-01T00:00:00.000Z"),
      endDate: new Date("2026-12-31T23:59:59.999Z"),
      targetRespondents: 150,
      isActive: true,
    },
  ];

  const existingPeriods = await prisma.surveyPeriod.count();
  if (existingPeriods === 0) {
    await prisma.surveyPeriod.createMany({ data: periods });
  }

  // Survey SKM PermenPANRB 14/2017
  const skm = await prisma.survey.upsert({
    where: { code: "SKM-2017" },
    update: {},
    create: {
      code: "SKM-2017",
      title: "Survei Kepuasan Masyarakat (SKM)",
      category: "SKM",
      description:
        "Instrumen resmi pengukuran kinerja unit pelayanan publik Polri berdasarkan 9 unsur PermenPANRB Nomor 14 Tahun 2017.",
      scaleMax: 4,
      isDefault: true,
      isActive: true,
      version: 1,
    },
  });

  const skmQuestionCount = await prisma.surveyQuestion.count({ where: { surveyId: skm.id } });
  if (skmQuestionCount === 0) {
    await prisma.surveyQuestion.createMany({
      data: SKM_QUESTIONS.map((q) => ({ ...q, surveyId: skm.id })),
    });
  }

  // Survey SPAK (Zona Integritas)
  const spak = await prisma.survey.upsert({
    where: { code: "SPAK-ZI" },
    update: {},
    create: {
      code: "SPAK-ZI",
      title: "Survei Persepsi Anti Korupsi (SPAK)",
      category: "SPAK",
      description:
        "Survei persepsi pengguna layanan terhadap integritas, transparansi, dan bebas pungli pada unit pelayanan Polri.",
      scaleMax: 4,
      isDefault: false,
      isActive: true,
      version: 1,
    },
  });

  const spakQuestionCount = await prisma.surveyQuestion.count({ where: { surveyId: spak.id } });
  if (spakQuestionCount === 0) {
    await prisma.surveyQuestion.createMany({
      data: SPAK_QUESTIONS.map((q) => ({ ...q, surveyId: spak.id })),
    });
  }

  console.log("Seed master selesai: pengaturan Satker, 3 akun admin, 5 unit layanan, 4 periode 2026, template SKM (9 unsur) & SPAK (5 unsur).");
}

async function seedDemoResponses() {
  const existingDemo = await prisma.surveyResponse.count({ where: { isDemo: true } });
  if (existingDemo > 0) {
    console.log(`Data simulasi sudah tersedia (${existingDemo} respon). Melewati duplikasi.`);
    return;
  }

  const [skm, spak, units, periods, operator] = await Promise.all([
    prisma.survey.findUniqueOrThrow({ where: { code: "SKM-2017" }, include: { questions: { orderBy: { sortOrder: "asc" } } } }),
    prisma.survey.findUniqueOrThrow({ where: { code: "SPAK-ZI" }, include: { questions: { orderBy: { sortOrder: "asc" } } } }),
    prisma.serviceUnit.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.surveyPeriod.findMany({ orderBy: { startDate: "asc" } }),
    prisma.user.findUnique({ where: { username: "operator" } }),
  ]);

  const rng = createRng(20261128);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];

  const genders = ["LAKI_LAKI", "PEREMPUAN"];
  const ageGroups = ["<20", "20-29", "30-39", "40-49", ">=50"];
  const educations = ["SD", "SMP", "SMA", "D3", "S1", "S2_S3"];
  const occupations = ["PNS_TNI_POLRI", "SWASTA", "WIRASWASTA", "PELAJAR_MAHASISWA", "LAINNYA"];
  const channels = ["QR", "QR", "QR", "WEB", "KIOSK"];

  // Profil skor realistis tiap unit agar laporan perbandingan & unsur terlemah terlihat jelas
  const unitBias: Record<string, number> = {
    SKCK: 0.35,
    SPKT: 0.2,
    LANTAS: 0.05,
    SIM: -0.1,
    RESKRIM: -0.25,
  };

  // U3 (Waktu Penyelesaian) dan U9 (Sarana Prasarana) sengaja sedikit lebih rendah untuk bahan evaluasi nyata
  const elementBias: Record<string, number> = {
    U1: 0.15,
    U2: 0.1,
    U3: -0.4,
    U4: 0.25,
    U5: 0.15,
    U6: 0.2,
    U7: 0.25,
    U8: -0.15,
    U9: -0.35,
  };

  const sampleFeedbacks = [
    {
      text: "[SIMULASI] Waktu tunggu antrean foto pada jam sibuk pagi masih cukup lama, mohon penambahan kursi tunggu.",
      category: "KELUHAN",
      status: "DIPROSES",
      notes: "Koordinasi penambahan 15 kursi ruang tunggu dan penjadwalan loket tambahan pukul 08.00-11.00.",
    },
    {
      text: "[SIMULASI] Petugas loket sangat ramah dan menjelaskan syarat dengan jelas dari awal.",
      category: "APRESIASI",
      status: "SELESAI",
      notes: "Disampaikan sebagai apresiasi pada apel pagi fungsi pelayanan.",
    },
    {
      text: "[SIMULASI] Papan informasi alur pendaftaran sebaiknya diperbesar agar lansia mudah membaca.",
      category: "SARAN",
      status: "SELESAI",
      notes: "Papan informasi alur berukuran besar telah dipasang di pintu masuk loket.",
    },
    {
      text: "[SIMULASI] Area parkir kendaraan roda dua di dekat loket pelayanan masih kurang teduh saat siang hari.",
      category: "KELUHAN",
      status: "BARU",
      notes: null,
    },
    {
      text: "[SIMULASI] Mohon disediakan pengumuman estimasi waktu penyelesaian di layar antrean.",
      category: "SARAN",
      status: "BARU",
      notes: null,
    },
    {
      text: "[SIMULASI] Formulir digital sudah membantu, namun sinyal Wi-Fi ruang tunggu kadang terputus.",
      category: "KELUHAN",
      status: "DIPROSES",
      notes: "Tim TIK sedang melakukan pengecekan titik akses Wi-Fi di ruang pelayanan terpadu.",
    },
  ];

  let refCounter = 1000;
  let feedbackIdx = 0;

  // Bangkitkan 180 respon SKM tersebar di TW I - TW IV 2026 (tren naik bertahap)
  const countsPerPeriod = [32, 40, 48, 60];
  const periodTrend = [-0.25, -0.1, 0.05, 0.22];

  for (let pIdx = 0; pIdx < periods.length; pIdx++) {
    const period = periods[pIdx];
    const total = countsPerPeriod[pIdx] ?? 35;
    const startMs = period.startDate.getTime();
    const endMs = Math.min(period.endDate.getTime(), new Date("2026-11-27T12:00:00.000Z").getTime());

    for (let i = 0; i < total; i++) {
      const unit = pick(units);
      refCounter++;
      const submittedAt = new Date(startMs + Math.floor(rng() * Math.max(endMs - startMs, 86400000)));
      const hasFeedback = i % 10 === 0;
      const fb = hasFeedback ? sampleFeedbacks[feedbackIdx++ % sampleFeedbacks.length] : null;

      const created = await prisma.surveyResponse.create({
        data: {
          referenceCode: `SIM-SKM-${refCounter}`,
          surveyId: skm.id,
          serviceUnitId: unit.id,
          periodId: period.id,
          channel: pick(channels),
          gender: pick(genders),
          ageGroup: pick(ageGroups),
          education: pick(educations),
          occupation: pick(occupations),
          queueNumber: rng() > 0.5 ? `${unit.code}-${String(10 + (i % 89))}` : null,
          feedbackText: fb ? fb.text : null,
          validationStatus: "VALID",
          isDemo: true,
          submittedAt,
          answers: {
            create: skm.questions.map((q) => {
              const raw =
                3.25 +
                (unitBias[unit.code] ?? 0) +
                (elementBias[q.elementCode] ?? 0) +
                (periodTrend[pIdx] ?? 0) +
                (rng() - 0.5) * 1.3;
              const score = Math.max(1, Math.min(4, Math.round(raw)));
              return {
                questionId: q.id,
                score,
                elementCodeSnapshot: q.elementCode,
                elementNameSnapshot: q.elementName,
                questionTextSnapshot: q.questionText,
              };
            }),
          },
        },
      });

      if (fb) {
        await prisma.followUp.create({
          data: {
            responseId: created.id,
            serviceUnitId: unit.id,
            category: fb.category,
            status: fb.status,
            actionNotes: fb.notes,
            handledById: fb.status !== "BARU" ? operator?.id ?? null : null,
          },
        });
      }
    }
  }

  // Tambahkan 35 respon simulasi SPAK pada TW IV 2026
  const activePeriod = periods[periods.length - 1];
  for (let i = 0; i < 35; i++) {
    const unit = pick(units);
    refCounter++;
    const submittedAt = new Date(
      activePeriod.startDate.getTime() +
        Math.floor(rng() * (new Date("2026-11-27T12:00:00.000Z").getTime() - activePeriod.startDate.getTime()))
    );

    await prisma.surveyResponse.create({
      data: {
        referenceCode: `SIM-SPAK-${refCounter}`,
        surveyId: spak.id,
        serviceUnitId: unit.id,
        periodId: activePeriod.id,
        channel: pick(channels),
        gender: pick(genders),
        ageGroup: pick(ageGroups),
        education: pick(educations),
        occupation: pick(occupations),
        validationStatus: "VALID",
        isDemo: true,
        submittedAt,
        answers: {
          create: spak.questions.map((q) => {
            const raw = 3.55 + (unitBias[unit.code] ?? 0) * 0.5 + (rng() - 0.5) * 0.9;
            const score = Math.max(1, Math.min(4, Math.round(raw)));
            return {
              questionId: q.id,
              score,
              elementCodeSnapshot: q.elementCode,
              elementNameSnapshot: q.elementName,
              questionTextSnapshot: q.questionText,
            };
          }),
        },
      },
    });
  }

  console.log("Seed data simulasi selesai: 180 respon SKM (TW I-IV 2026) + 35 respon SPAK + tindak lanjut.");
}

async function main() {
  const withDemo = process.argv.includes("--demo");
  await seedMaster();
  if (withDemo) {
    await seedDemoResponses();
  }
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
