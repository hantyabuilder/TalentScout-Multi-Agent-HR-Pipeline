import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-helium";
const MAX_TEXT_LENGTH = 40000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "" || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "Kunci API Gemini belum dikonfigurasi. Silakan periksa panel Settings > Secrets."
    );
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function parseJsonResponse<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error("Respons AI kosong dan tidak dapat diproses.");
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error("Format JSON dari model AI tidak valid. Silakan coba ulang.");
  }
}

function formatApiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; statusCode?: number; message?: string };
  const status = errObj?.statusCode || errObj?.status || 500;
  const rawMessage = errObj?.message || "Terjadi kesalahan saat menghubungi layanan AI.";

  if (status === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        "Akses API Gemini ditolak (403). Periksa kunci API Anda di panel Settings > Secrets.",
    };
  }
  if (status === 400 && /API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 400,
      message:
        "Kunci API Gemini tidak valid. Periksa kembali di panel Settings > Secrets.",
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        "Batas kuota permintaan Gemini tercapai (429). Tunggu beberapa saat lalu coba ulang.",
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      message: `Model AI (${MODEL_NAME}) tidak ditemukan atau tidak tersedia untuk kunci API ini.`,
    };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: rawMessage };
}

async function runStructuredAgent<T>(options: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  thinkingLevel: "low" | "medium";
}): Promise<T> {
  const ai = getAiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: options.systemInstruction,
        input: options.input,
        generation_config: {
          thinking_level: options.thinkingLevel,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: options.schema,
        },
        store: false,
      });

      return parseJsonResponse<T>(interaction.output_text);
    } catch (err) {
      lastError = err;
      const errObj = err as { status?: number; message?: string };
      const isTransient =
        errObj?.status === 503 ||
        errObj?.status === 502 ||
        errObj?.status === 429 ||
        /temporarily unavailable|fetch failed|timeout/i.test(errObj?.message || "");
      if (attempt === 0 && isTransient) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

function validateCoreInputs(body: { jobDesc?: unknown; candidateCv?: unknown }): {
  jobDesc: string;
  candidateCv: string;
} | { error: string } {
  const jobDesc = typeof body.jobDesc === "string" ? body.jobDesc.trim() : "";
  const candidateCv = typeof body.candidateCv === "string" ? body.candidateCv.trim() : "";

  if (jobDesc.length < 30) {
    return {
      error: "Deskripsi Pekerjaan terlalu singkat (minimal 30 karakter).",
    };
  }
  if (candidateCv.length < 30) {
    return {
      error: "Teks CV / Profil Kandidat terlalu singkat (minimal 30 karakter).",
    };
  }
  if (jobDesc.length > MAX_TEXT_LENGTH || candidateCv.length > MAX_TEXT_LENGTH) {
    return {
      error: `Panjang teks melebihi batas maksimal ${MAX_TEXT_LENGTH.toLocaleString("id-ID")} karakter.`,
    };
  }
  return { jobDesc, candidateCv };
}

const screenerSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    candidateName: { type: "string" },
    targetRole: { type: "string" },
    experienceSummary: { type: "string" },
    yearsOfExperience: { type: "string" },
    relevanceLevel: {
      type: "string",
      enum: ["Sangat Tinggi", "Tinggi", "Sedang", "Rendah"],
    },
    matchedSkills: {
      type: "array",
      items: {
        type: "object",
        properties: {
          skill: { type: "string" },
          category: { type: "string", enum: ["Wajib", "Nilai Tambah"] },
          evidence: { type: "string" },
        },
        required: ["skill", "category", "evidence"],
      },
    },
    skillGaps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          skill: { type: "string" },
          severity: { type: "string", enum: ["Kritis", "Sedang", "Minor"] },
          note: { type: "string" },
        },
        required: ["skill", "severity", "note"],
      },
    },
    measurableAchievements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          claim: { type: "string" },
          metric: { type: "string" },
          relevance: { type: "string" },
        },
        required: ["claim", "metric", "relevance"],
      },
    },
    screenerNote: { type: "string" },
  },
  required: [
    "candidateName",
    "targetRole",
    "experienceSummary",
    "yearsOfExperience",
    "relevanceLevel",
    "matchedSkills",
    "skillGaps",
    "measurableAchievements",
    "screenerNote",
  ],
};

const evaluatorSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    careerConsistency: { type: "string" },
    tenureAssessment: {
      type: "array",
      items: {
        type: "object",
        properties: {
          company: { type: "string" },
          role: { type: "string" },
          duration: { type: "string" },
          assessment: { type: "string" },
          flag: { type: "string", enum: ["Normal", "Perlu Cek", "Singkat"] },
        },
        required: ["company", "role", "duration", "assessment", "flag"],
      },
    },
    portfolioRelevance: { type: "string" },
    strengths: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
        },
        required: ["title", "detail"],
      },
    },
    validationAreas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          issue: { type: "string" },
          severity: { type: "string", enum: ["Tinggi", "Sedang", "Rendah"] },
          category: { type: "string" },
          reason: { type: "string" },
          suggestedClarification: { type: "string" },
        },
        required: [
          "issue",
          "severity",
          "category",
          "reason",
          "suggestedClarification",
        ],
      },
    },
    evaluatorVerdict: { type: "string" },
  },
  required: [
    "careerConsistency",
    "tenureAssessment",
    "portfolioRelevance",
    "strengths",
    "validationAreas",
    "evaluatorVerdict",
  ],
};

const interviewerSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    interviewFocus: { type: "string" },
    recommendedDuration: { type: "string" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "integer" },
          type: {
            type: "string",
            enum: ["Teknis", "Behavioral", "Klarifikasi CV"],
          },
          targetArea: { type: "string" },
          question: { type: "string" },
          rationale: { type: "string" },
          goodAnswerIndicator: { type: "string" },
          redFlagAnswerIndicator: { type: "string" },
        },
        required: [
          "id",
          "type",
          "targetArea",
          "question",
          "rationale",
          "goodAnswerIndicator",
          "redFlagAnswerIndicator",
        ],
      },
    },
    panelTips: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["interviewFocus", "recommendedDuration", "questions", "panelTips"],
};

const reporterSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    matchScore: { type: "integer" },
    scoreBreakdown: {
      type: "object",
      properties: {
        hardSkills: { type: "integer" },
        experience: { type: "integer" },
        careerConsistency: { type: "integer" },
        measurableImpact: { type: "integer" },
      },
      required: [
        "hardSkills",
        "experience",
        "careerConsistency",
        "measurableImpact",
      ],
    },
    recommendation: {
      type: "string",
      enum: ["Lanjut Wawancara User", "Cadangan", "Tidak Direkomendasikan"],
    },
    headline: { type: "string" },
    executiveSummary: { type: "string" },
    topReasons: {
      type: "array",
      items: { type: "string" },
    },
    keyRisks: {
      type: "array",
      items: { type: "string" },
    },
    nextSteps: {
      type: "array",
      items: { type: "string" },
    },
    readyToSendMemo: { type: "string" },
  },
  required: [
    "matchScore",
    "scoreBreakdown",
    "recommendation",
    "headline",
    "executiveSummary",
    "topReasons",
    "keyRisks",
    "nextSteps",
    "readyToSendMemo",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Agen 1: CV & Experience Screener
  app.post("/api/agents/screener", async (req: Request, res: Response) => {
    const validated = validateCoreInputs(req.body ?? {});
    if ("error" in validated) {
      res.status(400).json({ error: validated.error });
      return;
    }

    try {
      const result = await runStructuredAgent({
        thinkingLevel: "low",
        systemInstruction: `Anda adalah Agen 1: CV & Experience Screener senior yang sangat teliti dan objektif.
Seluruh output WAJIB dalam Bahasa Indonesia profesional (istilah teknis seperti React, SQL, Core Web Vitals tetap natural).
Tugas Anda:
1. Bandingkan secara faktual isi CV kandidat dengan persyaratan WAJIB dan NILAI TAMBAH pada Deskripsi Pekerjaan.
2. Jangan mengarang fakta atau keterampilan yang tidak tertulis di CV.
3. Ekstrak nama kandidat (jika tidak tertulis, gunakan "Kandidat") dan posisi target dari Job Desc.
4. Catat kecocokan keahlian (matchedSkills) disertai bukti spesifik dari CV, dan celah keahlian (skillGaps) dengan tingkat keparahan ("Kritis" untuk syarat wajib utama yang hilang, "Sedang" untuk parsial, "Minor" untuk nilai tambah).
5. Catat pencapaian terukur yang relevan. Jika CV hanya memuat klaim kabur tanpa angka, tulis di metric sebagai "Belum terukur" dan beri catatan jujur.`,
        input: `DESKRIPSI PEKERJAAN (JOB DESC):\n${validated.jobDesc}\n\n---\n\nTEKS CV / PROFIL KANDIDAT:\n${validated.candidateCv}`,
        schema: screenerSchema,
      });

      res.json({ result });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Agen 2: Competency & Red-Flag Evaluator
  app.post("/api/agents/evaluator", async (req: Request, res: Response) => {
    const validated = validateCoreInputs(req.body ?? {});
    if ("error" in validated) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const screenerResult = req.body?.screenerResult ?? null;

    try {
      const result = await runStructuredAgent({
        thinkingLevel: "medium",
        systemInstruction: `Anda adalah Agen 2: Competency & Red-Flag Evaluator (Evaluator Kompetensi & Anomali) yang adil, objektif, dan bebas bias.
Seluruh output WAJIB dalam Bahasa Indonesia profesional.
Tugas Anda:
1. Menilai konsistensi riwayat karier, progres peran/tanggung jawab, serta masa kerja (tenure) di tiap perusahaan. Beri flag: "Normal" (>= 1,5 thn atau peran saat ini wajar), "Singkat" (< 1 thn dan sudah pindah), atau "Perlu Cek" (jeda karier, penjelasan terbatas, atau transisi mendadak).
2. Menilai relevansi proyek/portofolio terhadap tantangan nyata di Job Desc.
3. Merangkum kekuatan objektif kandidat berbasis bukti CV.
4. Mendeteksi area yang perlu divalidasi/diklarifikasi (jeda karier panjang, masa kerja pendek, klaim pencapaian tanpa angka konkret, kesenjangan level senioritas vs pengalaman aktual). Hindari menghakimi—bingkai secara profesional sebagai hal yang perlu diklarifikasi saat wawancara.`,
        input: `DESKRIPSI PEKERJAAN:\n${validated.jobDesc}\n\n---\n\nTEKS CV KANDIDAT:\n${validated.candidateCv}\n\n---\n\nHASIL AGEN 1 (SCREENER):\n${JSON.stringify(screenerResult)}`,
        schema: evaluatorSchema,
      });

      res.json({ result });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Agen 3: Custom Interview Question Generator
  app.post("/api/agents/interviewer", async (req: Request, res: Response) => {
    const validated = validateCoreInputs(req.body ?? {});
    if ("error" in validated) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const screenerResult = req.body?.screenerResult ?? null;
    const evaluatorResult = req.body?.evaluatorResult ?? null;

    try {
      const result = await runStructuredAgent({
        thinkingLevel: "low",
        systemInstruction: `Anda adalah Agen 3: Custom Interview Question Generator (Perancang Pertanyaan Wawancara).
Seluruh output WAJIB dalam Bahasa Indonesia profesional.
Tugas Anda:
1. Buat tepat 6 pertanyaan wawancara yang tajam, spesifik, dan kontekstual terhadap CV kandidat ini (kombinasikan tipe "Teknis", "Behavioral", dan "Klarifikasi CV"). Hindari pertanyaan generik seperti "apa kelebihan dan kekurangan Anda".
2. Targetkan celah keahlian dari Agen 1, klaim proyek spesifik di CV, serta anomali/jeda/klaim tanpa angka dari Agen 2.
3. Untuk setiap pertanyaan (id 1 sampai 6), sertakan:
   - rationale: alasan singkat mengapa pertanyaan ini penting untuk kandidat ini.
   - goodAnswerIndicator: indikator jawaban kuat, konkret, berbasis bukti/metrik/STAR.
   - redFlagAnswerIndicator: indikator jawaban meragukan, terlalu umum, defensif, atau tidak selaras dengan klaim CV.
4. Sertakan 3 tips praktis bagi panel pewawancara.`,
        input: `DESKRIPSI PEKERJAAN:\n${validated.jobDesc}\n\n---\n\nTEKS CV KANDIDAT:\n${validated.candidateCv}\n\n---\n\nHASIL AGEN 1 (SCREENER):\n${JSON.stringify(screenerResult)}\n\n---\n\nHASIL AGEN 2 (EVALUATOR):\n${JSON.stringify(evaluatorResult)}`,
        schema: interviewerSchema,
      });

      res.json({ result });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Agen 4: Hiring Committee Reporter
  app.post("/api/agents/reporter", async (req: Request, res: Response) => {
    const validated = validateCoreInputs(req.body ?? {});
    if ("error" in validated) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const screenerResult = req.body?.screenerResult ?? null;
    const evaluatorResult = req.body?.evaluatorResult ?? null;
    const interviewerResult = req.body?.interviewerResult ?? null;

    try {
      const result = await runStructuredAgent({
        thinkingLevel: "medium",
        systemInstruction: `Anda adalah Agen 4: Hiring Committee Reporter (Penyusun Laporan Keputusan Rekrutmen).
Seluruh output WAJIB dalam Bahasa Indonesia profesional, lugas, dan siap dikirim ke manajer perekrutan (Hiring Manager).
Tugas Anda:
1. Sintesis seluruh temuan Agen 1, 2, dan 3 menjadi skor kecocokan objektif 1–100 (integer) beserta 4 rincian skor (hardSkills, experience, careerConsistency, measurableImpact masing-masing 0–100). Skor keseluruhan harus selaras secara logis dengan keempat sub-skor dan jumlah celah keahlian kritis.
2. Tetapkan rekomendasi status tepat salah satu dari:
   - "Lanjut Wawancara User" (umumnya skor >= 75 dan tidak ada blocker fatal)
   - "Cadangan" (umumnya skor 55–74 atau ada beberapa celah yang perlu diverifikasi)
   - "Tidak Direkomendasikan" (umumnya skor < 55 atau persyaratan wajib inti tidak terpenuhi)
3. Susun headline 1 kalimat yang tajam, executiveSummary (2–3 kalimat padat), topReasons (3 poin), keyRisks (2–3 poin), nextSteps (2–3 langkah konkret).
4. Susun readyToSendMemo: memo singkat 1 paragraf siap salin/kirim ke Hiring Manager lewat email atau chat internal.`,
        input: `DESKRIPSI PEKERJAAN:\n${validated.jobDesc}\n\n---\n\nTEKS CV KANDIDAT:\n${validated.candidateCv}\n\n---\n\nHASIL AGEN 1 (SCREENER):\n${JSON.stringify(screenerResult)}\n\n---\n\nHASIL AGEN 2 (EVALUATOR):\n${JSON.stringify(evaluatorResult)}\n\n---\n\nHASIL AGEN 3 (PEWAWANCARA):\n${JSON.stringify(interviewerResult)}`,
        schema: reporterSchema,
      });

      res.json({ result });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname, "dist");

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`TalentScout server berjalan di http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Gagal menjalankan server:", err);
  process.exit(1);
});
