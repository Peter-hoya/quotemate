/**
 * 제안서 PDF 생성 유틸 (html2pdf.js 기반)
 * 견적서 PDF와 동일한 HTML 문자열 방식 사용
 */

interface ProposalSection {
  section_type: string;
  title: string;
  content: string;
  sort_order: number;
  is_visible: boolean;
}

interface ProposalPdfData {
  coverTitle: string;
  coverSubtitle: string;
  companyName: string;
  sections: ProposalSection[];
}

const sectionIcons: Record<string, string> = {
  consultation_summary: "📋",
  current_problem: "⚠️",
  proposal_direction: "🎯",
  scope_of_work: "📐",
  detailed_estimate: "💰",
  included_scope: "✅",
  excluded_scope: "🚫",
  timeline: "📅",
  client_preparation: "📦",
  expected_benefits: "📈",
  next_steps: "➡️",
  important_notes: "📌",
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMarkdownContent(content: string): string {
  return content
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "<br/>";

      // 테이블 헤더 구분선 스킵
      if (/^\|[-\s|:]+\|$/.test(trimmed)) return "";

      // 테이블 행
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        const cells = trimmed.slice(1, -1).split("|").map((c) => c.trim());
        return `<div class="table-row" style="display:grid;grid-template-columns:repeat(${cells.length},1fr);gap:8px;padding:6px 0;border-bottom:1px solid #eee;">
          ${cells.map((c) => `<span style="padding:0 4px;font-size:11px;">${applyBold(escapeHtml(c))}</span>`).join("")}
        </div>`;
      }

      // 불렛포인트
      if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
        const text = trimmed.slice(2).trim();
        return `<div style="display:flex;gap:6px;padding:3px 0 3px 8px;">
          <span style="color:#3182f6;flex-shrink:0;">•</span>
          <span>${applyBold(escapeHtml(text))}</span>
        </div>`;
      }

      // 번호 목록
      if (/^\d+\.\s/.test(trimmed)) {
        return `<div style="padding:3px 0 3px 8px;font-weight:500;">${applyBold(escapeHtml(trimmed))}</div>`;
      }

      return `<p style="padding:3px 0;">${applyBold(escapeHtml(trimmed))}</p>`;
    })
    .join("");
}

function applyBold(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight:700;color:#111;">$1</strong>');
}

function buildProposalHtml(data: ProposalPdfData): string {
  const visibleSections = data.sections
    .filter((s) => s.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order);

  const sectionsHtml = visibleSections
    .map((section, index) => {
      const icon = sectionIcons[section.section_type] || "📄";
      return `
      <div class="section-card" style="break-inside:avoid;margin-bottom:16px;">
        <div class="section-header">
          <span class="section-number">SECTION ${String(index + 1).padStart(2, "0")}</span>
          <span class="section-icon">${icon}</span>
          <span class="section-title">${escapeHtml(section.title)}</span>
        </div>
        <div class="section-body">
          ${renderMarkdownContent(section.content)}
        </div>
      </div>`;
    })
    .join("");

  return `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Noto Sans KR',sans-serif; color:#222; line-height:1.5; background:#fff; }
    .page { width:210mm; padding:16mm; margin:0 auto; background:#fff; }

    /* Cover */
    .cover {
      background: linear-gradient(135deg, #1a1a1a, #2d2d2d);
      color: #fff;
      text-align: center;
      padding: 60px 40px;
      border-radius: 12px;
      margin-bottom: 24px;
    }
    .cover-icon { font-size: 48px; margin-bottom: 20px; opacity: 0.8; }
    .cover h1 { font-size: 26px; font-weight: 700; margin-bottom: 12px; letter-spacing: -0.5px; }
    .cover p { font-size: 15px; color: #ccc; }

    /* Section */
    .section-card {
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 16px;
    }
    .section-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      background: #f9fafb;
      border-bottom: 1px solid #e5e7eb;
    }
    .section-number {
      font-size: 10px;
      font-weight: 700;
      color: #3182f6;
      background: #eff6ff;
      padding: 3px 8px;
      border-radius: 4px;
      letter-spacing: 0.5px;
    }
    .section-icon { font-size: 16px; }
    .section-title { font-size: 14px; font-weight: 700; color: #111; }
    .section-body {
      padding: 16px 20px;
      font-size: 13px;
      color: #374151;
      line-height: 1.7;
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="cover">
      <div class="cover-icon">📑</div>
      <h1>${escapeHtml(data.coverSubtitle || data.coverTitle)}</h1>
      <p>${data.coverSubtitle ? escapeHtml(data.coverTitle) : ""}</p>
    </div>
    ${sectionsHtml}
  </div>
</body>
</html>`;
}

export async function generateProposalPdf(data: ProposalPdfData): Promise<void> {
  const html2pdf = (await import("html2pdf.js")).default;

  const htmlString = buildProposalHtml(data);

  const container = document.createElement("div");
  container.innerHTML = htmlString;
  document.body.appendChild(container);

  const element = container.querySelector(".page") as HTMLElement;

  await html2pdf()
    .set({
      margin: 0,
      filename: `${data.companyName}_제안서_${new Date().toISOString().slice(0, 10)}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    })
    .from(element)
    .save();

  document.body.removeChild(container);
}
