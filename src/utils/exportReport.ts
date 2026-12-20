import type { PipelineResults } from "../types";

export function formatInterviewGuideText(results: PipelineResults): string {
  const { screener, interviewer, reporter } = results;
  if (!interviewer) return "";

  const candidate = screener?.candidateName || "Kandidat";
  const role = screener?.targetRole || "Posisi Terkait";
  const lines: string[] = [
    `PANDUAN WAWANCARA — ${candidate.toUpperCase()}`,
    `Posisi: ${role}`,
    `Fokus Utama: ${interviewer.interviewFocus}`,
    `Durasi Disarankan: ${interviewer.recommendedDuration}`,
  ];

  if (reporter) {
    lines.push(
      `Skor Kecocokan Awal: ${reporter.matchScore}/100 (${reporter.recommendation})`
    );
  }

  lines.push("", "----------------------------------------", "");

  interviewer.questions.forEach((q, idx) => {
    lines.push(`${idx + 1}. [${q.type}] ${q.question}`);
    lines.push(`   Target Area: ${q.targetArea}`);
    lines.push(`   Alasan Ditanyakan: ${q.rationale}`);
    lines.push(`   Indikator Jawaban Baik: ${q.goodAnswerIndicator}`);
    lines.push(`   Indikator Jawaban Meragukan: ${q.redFlagAnswerIndicator}`);
    lines.push("");
  });

  if (interviewer.panelTips.length > 0) {
    lines.push("TIPS UNTUK PANEL PEWAWANCARA:");
    interviewer.panelTips.forEach((tip, i) => {
      lines.push(`${i + 1}. ${tip}`);
    });
  }

  return lines.join("\n").trim();
}

export function buildMarkdownReport(results: PipelineResults): string {
  const { screener, evaluator, interviewer, reporter } = results;
  const candidate = screener?.candidateName || "Kandidat";
  const role = screener?.targetRole || "Posisi Terkait";
  const dateStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const md: string[] = [
    `# Laporan Evaluasi Kandidat — TalentScout Multi-Agent HR Pipeline`,
    ``,
    `- **Nama Kandidat:** ${candidate}`,
    `- **Posisi Target:** ${role}`,
    `- **Tanggal Evaluasi:** ${dateStr}`,
  ];

  if (reporter) {
    md.push(`- **Skor Kecocokan:** ${reporter.matchScore}/100`);
    md.push(`- **Rekomendasi Status:** **${reporter.recommendation}**`);
    md.push(
      ``,
      `---`,
      ``,
      `## Ringkasan Komite Rekrutmen (Agen 4)`,
      ``,
      `### ${reporter.headline}`,
      ``,
      reporter.executiveSummary,
      ``,
      `#### Rincian Skor`,
      `| Dimensi | Skor |`,
      `| :--- | :---: |`,
      `| Keahlian Teknis & Wajib | ${reporter.scoreBreakdown.hardSkills}/100 |`,
      `| Relevansi Pengalaman | ${reporter.scoreBreakdown.experience}/100 |`,
      `| Konsistensi Karier | ${reporter.scoreBreakdown.careerConsistency}/100 |`,
      `| Dampak & Pencapaian Terukur | ${reporter.scoreBreakdown.measurableImpact}/100 |`,
      ``,
      `#### Alasan Utama`,
      ...reporter.topReasons.map((r) => `- ${r}`),
      ``,
      `#### Risiko / Perhatian Utama`,
      ...reporter.keyRisks.map((r) => `- ${r}`),
      ``,
      `#### Langkah Selanjutnya`,
      ...reporter.nextSteps.map((s) => `- ${s}`),
      ``,
      `#### Memo Siap Kirim untuk Manajer Perekrutan`,
      `> ${reporter.readyToSendMemo.replace(/\n/g, "\n> ")}`,
      ``
    );
  }

  if (screener) {
    md.push(
      `---`,
      ``,
      `## Penyaringan Pengalaman & Keahlian (Agen 1)`,
      ``,
      `- **Total Pengalaman Relevan:** ${screener.yearsOfExperience}`,
      `- **Tingkat Relevansi:** ${screener.relevanceLevel}`,
      ``,
      screener.experienceSummary,
      ``,
      `### Keahlian Cocok (Matched Skills)`,
      ...screener.matchedSkills.map(
        (m) => `- **${m.skill}** (${m.category}) — ${m.evidence}`
      ),
      ``,
      `### Celah Keahlian (Skill Gaps)`,
      ...screener.skillGaps.map(
        (g) => `- **${g.skill}** (Tingkat: ${g.severity}) — ${g.note}`
      ),
      ``,
      `### Pencapaian Terukur`,
      ...screener.measurableAchievements.map(
        (a) => `- **${a.metric}** — ${a.claim} *(${a.relevance})*`
      ),
      ``,
      `*Catatan Screener:* ${screener.screenerNote}`,
      ``
    );
  }

  if (evaluator) {
    md.push(
      `---`,
      ``,
      `## Evaluasi Kompetensi & Anomali (Agen 2)`,
      ``,
      `**Konsistensi Karier:** ${evaluator.careerConsistency}`,
      ``,
      `**Relevansi Proyek/Portofolio:** ${evaluator.portfolioRelevance}`,
      ``,
      `### Evaluasi Masa Kerja`,
      `| Perusahaan | Peran | Durasi | Status | Penilaian |`,
      `| :--- | :--- | :--- | :--- | :--- |`,
      ...evaluator.tenureAssessment.map(
        (t) =>
          `| ${t.company} | ${t.role} | ${t.duration} | ${t.flag} | ${t.assessment} |`
      ),
      ``,
      `### Kekuatan Objektif`,
      ...evaluator.strengths.map((s) => `- **${s.title}:** ${s.detail}`),
      ``,
      `### Area Perlu Validasi / Red-Flag`,
      ...evaluator.validationAreas.map(
        (v) =>
          `- **${v.issue}** (${v.category} · Prioritas ${v.severity}): ${v.reason} — *Klarifikasi:* ${v.suggestedClarification}`
      ),
      ``,
      `*Simpulan Evaluator:* ${evaluator.evaluatorVerdict}`,
      ``
    );
  }

  if (interviewer) {
    md.push(
      `---`,
      ``,
      `## Panduan Pertanyaan Wawancara (Agen 3)`,
      ``,
      `- **Fokus Wawancara:** ${interviewer.interviewFocus}`,
      `- **Durasi Disarankan:** ${interviewer.recommendedDuration}`,
      ``
    );
    interviewer.questions.forEach((q, idx) => {
      md.push(
        `### ${idx + 1}. [${q.type}] ${q.question}`,
        `- **Target Area:** ${q.targetArea}`,
        `- **Alasan:** ${q.rationale}`,
        `- **Indikator Jawaban Baik:** ${q.goodAnswerIndicator}`,
        `- **Indikator Jawaban Meragukan:** ${q.redFlagAnswerIndicator}`,
        ``
      );
    });
    if (interviewer.panelTips.length > 0) {
      md.push(`### Tips Panel Pewawancara`);
      interviewer.panelTips.forEach((tip) => md.push(`- ${tip}`));
      md.push(``);
    }
  }

  return md.join("\n").trim();
}

export function buildPlainTextReport(results: PipelineResults): string {
  const { screener, evaluator, interviewer, reporter } = results;
  const candidate = screener?.candidateName || "Kandidat";
  const role = screener?.targetRole || "Posisi Terkait";
  const dateStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const divider = "============================================================";
  const subDivider = "------------------------------------------------------------";

  const out: string[] = [
    divider,
    "LAPORAN EVALUASI KANDIDAT",
    "TalentScout Multi-Agent HR Pipeline",
    divider,
    `Nama Kandidat    : ${candidate}`,
    `Posisi Target    : ${role}`,
    `Tanggal Evaluasi : ${dateStr}`,
  ];

  if (reporter) {
    out.push(
      `Skor Kecocokan   : ${reporter.matchScore}/100`,
      `Rekomendasi      : ${reporter.recommendation}`,
      "",
      subDivider,
      "AGEN 4: RINGKASAN KOMITE REKRUTMEN",
      subDivider,
      reporter.headline,
      "",
      reporter.executiveSummary,
      "",
      "Rincian Skor:",
      `  - Keahlian Teknis & Wajib    : ${reporter.scoreBreakdown.hardSkills}/100`,
      `  - Relevansi Pengalaman       : ${reporter.scoreBreakdown.experience}/100`,
      `  - Konsistensi Karier         : ${reporter.scoreBreakdown.careerConsistency}/100`,
      `  - Dampak & Pencapaian Terukur: ${reporter.scoreBreakdown.measurableImpact}/100`,
      "",
      "Alasan Utama:",
      ...reporter.topReasons.map((r, i) => `  ${i + 1}. ${r}`),
      "",
      "Risiko / Perhatian Utama:",
      ...reporter.keyRisks.map((r, i) => `  ${i + 1}. ${r}`),
      "",
      "Langkah Selanjutnya:",
      ...reporter.nextSteps.map((s, i) => `  ${i + 1}. ${s}`),
      "",
      "Memo Siap Kirim untuk Manajer Perekrutan:",
      reporter.readyToSendMemo,
      ""
    );
  }

  if (screener) {
    out.push(
      subDivider,
      "AGEN 1: PENYARING PENGALAMAN & KEAHLIAN",
      subDivider,
      `Pengalaman Relevan: ${screener.yearsOfExperience} (${screener.relevanceLevel})`,
      screener.experienceSummary,
      "",
      "Keahlian Cocok (Matched Skills):",
      ...screener.matchedSkills.map(
        (m) => `  - ${m.skill} [${m.category}]: ${m.evidence}`
      ),
      "",
      "Celah Keahlian (Skill Gaps):",
      ...screener.skillGaps.map(
        (g) => `  - ${g.skill} [Tingkat: ${g.severity}]: ${g.note}`
      ),
      "",
      "Pencapaian Terukur:",
      ...screener.measurableAchievements.map(
        (a) => `  - ${a.metric}: ${a.claim} (${a.relevance})`
      ),
      "",
      `Catatan: ${screener.screenerNote}`,
      ""
    );
  }

  if (evaluator) {
    out.push(
      subDivider,
      "AGEN 2: EVALUATOR KOMPETENSI & ANOMALI",
      subDivider,
      `Konsistensi Karier: ${evaluator.careerConsistency}`,
      `Relevansi Portofolio: ${evaluator.portfolioRelevance}`,
      "",
      "Evaluasi Masa Kerja:",
      ...evaluator.tenureAssessment.map(
        (t) =>
          `  - ${t.company} | ${t.role} (${t.duration}) [${t.flag}]\n    ${t.assessment}`
      ),
      "",
      "Kekuatan Objektif:",
      ...evaluator.strengths.map((s) => `  - ${s.title}: ${s.detail}`),
      "",
      "Area Perlu Validasi / Red-Flag:",
      ...evaluator.validationAreas.map(
        (v) =>
          `  - ${v.issue} [${v.category}, Prioritas ${v.severity}]\n    Alasan: ${v.reason}\n    Klarifikasi: ${v.suggestedClarification}`
      ),
      "",
      `Simpulan Evaluator: ${evaluator.evaluatorVerdict}`,
      ""
    );
  }

  if (interviewer) {
    out.push(subDivider, "AGEN 3: PANDUAN WAWANCARA", subDivider);
    out.push(formatInterviewGuideText(results));
  }

  return out.join("\n").trim();
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "kandidat"
  );
}
