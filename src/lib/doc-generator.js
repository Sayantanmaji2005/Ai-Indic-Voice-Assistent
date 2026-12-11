"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

function stripInlineFormatting(text = "") {
  return String(text || "")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 / $2)")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\pm/g, "±")
    .replace(/\\rightarrow/g, "→")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function sanitizeFileName(raw = "indica-document") {
  const cleaned = String(raw || "indica-document")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 64)
    .replace(/^-+|-+$/g, "");
  return cleaned || "indica-document";
}

function containsNonLatinScript(text = "") {
  return /[^\u0000-\u024F\u2000-\u206F\s]/.test(String(text || ""));
}

function normalizeResumeText(text = "") {
  return String(text || "")
    // Some generated resume fields arrive with tracking encoded as literal
    // spaces between letters (for example, "T a r g e t  R o l e").
    .replace(/(^|\s)((?:[A-Za-z]\s+){1,}[A-Za-z])(?=\s|[.,:;!?/|)]|$)/gm, (_, prefix, spacedWord) =>
      `${prefix}${spacedWord.replace(/\s+/g, "")}`
    )
    .replace(/[\t ]{2,}/g, " ")
    .trim();
}

function normalizeResumeBlocks(blocks = []) {
  return blocks.map((block) => ({
    ...block,
    ...(block.text ? { text: normalizeResumeText(block.text) } : {}),
    ...(Array.isArray(block.items) ? { items: block.items.map(normalizeResumeText) } : {}),
    ...(Array.isArray(block.headers) ? { headers: block.headers.map(normalizeResumeText) } : {}),
    ...(Array.isArray(block.rows) ? { rows: block.rows.map((row) => row.map(normalizeResumeText)) } : {}),
  }));
}

function buildResumePdf({ title, executiveSummary, blocks, fileName }) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 19;
  const contentWidth = pageWidth - margin * 2;
  const bottom = pageHeight - 17;
  let y = 22;

  const drawPageTop = (continuation = false) => {
    doc.setFillColor(15, 39, 56);
    doc.rect(0, 0, pageWidth, 3, "F");
    doc.setFillColor(18, 116, 122);
    doc.rect(0, 3, pageWidth, 1, "F");
    if (continuation) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`${title}  |  RESUME`, margin, 13);
    }
    y = continuation ? 21 : 23;
  };

  const addPage = () => {
    doc.addPage();
    drawPageTop(true);
  };

  const ensureSpace = (height) => {
    if (y + height > bottom) addPage();
  };

  const drawWrappedLines = (text, { font = "normal", size = 9.5, x = margin, width = contentWidth, lineHeight = 4.8, color = [39, 50, 62] } = {}) => {
    doc.setFont("helvetica", font);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(normalizeResumeText(stripInlineFormatting(text)), width);
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, x, y);
      y += lineHeight;
    }
    return lines.length;
  };

  drawPageTop();
  const candidateName = normalizeResumeText(stripInlineFormatting(title))
    .replace(/\s+(?:resume|cv)\s+(?:analysis|profile|review)$/i, "") || "Professional Resume";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(23);
  doc.setTextColor(15, 39, 56);
  const nameLines = doc.splitTextToSize(candidateName, contentWidth);
  for (const line of nameLines) {
    ensureSpace(10);
    doc.text(line, margin, y);
    y += 10;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(18, 116, 122);
  doc.text("PROFESSIONAL RESUME", margin, y + 1);
  y += 8;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  const drawSectionHeading = (heading) => {
    ensureSpace(12);
    y += 2;
    doc.setFillColor(18, 116, 122);
    doc.rect(margin, y - 3, 1.1, 5.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 39, 56);
    doc.text(normalizeResumeText(stripInlineFormatting(heading)).toUpperCase(), margin + 3, y + 1);
    y += 7;
  };

  if (executiveSummary) {
    drawSectionHeading("Profile Summary");
    drawWrappedLines(executiveSummary, { size: 9.4, lineHeight: 4.7 });
    y += 3;
  }

  for (const block of blocks) {
    if (block.type === "hr") {
      ensureSpace(5);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 4;
      continue;
    }

    if (["h1", "h2", "h3", "h4"].includes(block.type)) {
      drawSectionHeading(block.text);
      continue;
    }

    if (block.type === "paragraph" || block.type === "quote") {
      drawWrappedLines(block.text, { size: block.type === "quote" ? 9 : 9.4, lineHeight: 4.7 });
      y += 2;
      continue;
    }

    if (block.type === "bullets" || block.type === "numbers") {
      const fontSize = 9.2;
      const lineHeight = 4.6;
      for (const [index, item] of block.items.entries()) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(fontSize);
        const lines = doc.splitTextToSize(normalizeResumeText(stripInlineFormatting(item)), contentWidth - 7);
        lines.forEach((line, lineIndex) => {
          ensureSpace(lineHeight);
          if (lineIndex === 0) {
            doc.setTextColor(18, 116, 122);
            doc.text(block.type === "numbers" ? `${index + 1}.` : "•", margin + 1, y);
          }
          doc.setTextColor(39, 50, 62);
          doc.text(line, margin + 6, y);
          y += lineHeight;
        });
        y += 1;
      }
      y += 2;
      continue;
    }

    if (block.type === "table" && block.headers?.length) {
      ensureSpace(16);
      autoTable(doc, {
        startY: y,
        head: [block.headers],
        body: block.rows || [],
        margin: { left: margin, right: margin },
        styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.2, overflow: "linebreak", textColor: [39, 50, 62] },
        headStyles: { fillColor: [15, 39, 56], textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [245, 248, 250] },
      });
      y = (doc.lastAutoTable?.finalY || y + 16) + 5;
    }
  }

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(120, 132, 145);
    doc.text("Resume", margin, pageHeight - 8);
    doc.text(`${page} / ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: "right" });
  }

  doc.save(`${sanitizeFileName(fileName || candidateName)}.pdf`);
  return `${sanitizeFileName(fileName || candidateName)}.pdf`;
}

/**
 * Parses markdown into structured document blocks for both PDF and Word generation.
 */
export function parseDocBlocks(rawText = "") {
  const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", text: codeLines.join("\n") });
      continue;
    }

    if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    if (
      trimmed.startsWith("|") &&
      trimmed.endsWith("|") &&
      i + 1 < lines.length &&
      lines[i + 1].trim().includes("|-")
    ) {
      const headers = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => stripInlineFormatting(c));
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        rows.push(
          lines[i]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => stripInlineFormatting(c))
        );
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    if (trimmed.startsWith("#### ")) {
      blocks.push({ type: "h4", text: trimmed.slice(5) });
      i++;
      continue;
    }
    if (trimmed.startsWith("### ")) {
      blocks.push({ type: "h3", text: trimmed.slice(4) });
      i++;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      blocks.push({ type: "h2", text: trimmed.slice(3) });
      i++;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      blocks.push({ type: "h1", text: trimmed.slice(2) });
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const q = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        q.push(lines[i].trim().replace(/^>\s*/, ""));
        i++;
      }
      blocks.push({ type: "quote", text: q.join(" ") });
      continue;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
      const items = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith("- ") ||
          lines[i].trim().startsWith("* ") ||
          lines[i].trim().startsWith("• "))
      ) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push({ type: "bullets", items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ""));
        i++;
      }
      blocks.push({ type: "numbers", items });
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("- ") &&
      !lines[i].trim().startsWith("* ") &&
      !lines[i].trim().startsWith("• ") &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !lines[i].trim().startsWith("```") &&
      lines[i].trim() !== "---"
    ) {
      para.push(lines[i].trim());
      i++;
    }
    if (para.length > 0) {
      blocks.push({ type: "paragraph", text: para.join(" ") });
    }
  }

  return blocks;
}

/**
 * Renders a crisp high-DPI Unicode / Indic paginated PDF using native browser font shaping
 * (Devanagari, Bengali, Tamil, Telugu, etc.) inside jsPDF A4 pages so Indic characters never garble.
 */
function buildIndicCanvasPdf({ title, subtitle, executiveSummary, blocks, sources, category }) {
  const PAGE_W = 1240; // ~150 DPI A4 width
  const PAGE_H = 1754; // ~150 DPI A4 height
  const MARGIN_X = 96;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const FOOTER_Y = PAGE_H - 72;
  const MAX_Y = PAGE_H - 110;
  const FONT_FAMILY = `"Nirmala UI", "Noto Sans", "Kohinoor Devanagari", "Vrinda", "Segoe UI", system-ui, sans-serif`;

  const pages = [];
  let canvas = null;
  let ctx = null;
  let y = 0;

  const createPage = (isFirst = false) => {
    const c = document.createElement("canvas");
    c.width = PAGE_W;
    c.height = PAGE_H;
    const context = c.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, PAGE_W, PAGE_H);

    // Top accent bar
    context.fillStyle = "#0b252a";
    context.fillRect(0, 0, PAGE_W, 14);
    context.fillStyle = "#d35b37";
    context.fillRect(0, 14, PAGE_W, 4);

    if (isFirst) {
      context.fillStyle = "#d35b37";
      context.font = `700 20px ${FONT_FAMILY}`;
      const badge = category ? `INDICA STUDIO  •  ${String(category).replace(/_/g, " ").toUpperCase()}` : "INDICA AI DOCUMENT";
      context.fillText(badge, MARGIN_X, 74);

      context.fillStyle = "#0b252a";
      context.font = `700 38px ${FONT_FAMILY}`;
      const titleLines = wrapCanvasText(context, stripInlineFormatting(title), CONTENT_W);
      let ty = 124;
      for (const line of titleLines) {
        context.fillText(line, MARGIN_X, ty);
        ty += 48;
      }

      if (subtitle) {
        context.fillStyle = "#6b7280";
        context.font = `400 20px ${FONT_FAMILY}`;
        const subtitleLines = wrapCanvasText(context, stripInlineFormatting(subtitle), CONTENT_W);
        for (const line of subtitleLines) {
          context.fillText(line, MARGIN_X, ty + 4);
          ty += 26;
        }
        ty += 8;
      }

      context.strokeStyle = "#e5e7eb";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(MARGIN_X, ty + 8);
      context.lineTo(PAGE_W - MARGIN_X, ty + 8);
      context.stroke();
      y = ty + 44;
    } else {
      context.fillStyle = "#9ca3af";
      context.font = `600 18px ${FONT_FAMILY}`;
      const continuationTitle = wrapCanvasText(context, stripInlineFormatting(title), CONTENT_W);
      let titleY = 56;
      for (const line of continuationTitle) {
        context.fillText(line, MARGIN_X, titleY);
        titleY += 24;
      }
      y = Math.max(108, titleY + 12);
    }

    pages.push(c);
    canvas = c;
    ctx = context;
  };

  function wrapCanvasText(context, text, maxWidth) {
    const clean = String(text || "");
    if (!clean) return [""];
    const words = clean.split(/\s+/);
    const lines = [];
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (context.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) lines.push(current);
      current = "";

      // URLs, email addresses, and other unbroken tokens still need to fit
      // inside the page instead of being clipped at the right edge.
      for (const char of Array.from(w)) {
        const charCandidate = current + char;
        if (current && context.measureText(charCandidate).width > maxWidth) {
          lines.push(current);
          current = char;
        } else {
          current = charCandidate;
        }
      }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : [""];
  }

  const ensureSpace = (needed) => {
    if (!canvas || y + needed > MAX_Y) {
      createPage(false);
    }
  };

  createPage(true);

  if (executiveSummary) {
    ctx.font = `500 22px ${FONT_FAMILY}`;
    const summaryLines = wrapCanvasText(ctx, stripInlineFormatting(executiveSummary), CONTENT_W - 48);
    const boxH = 52 + summaryLines.length * 32 + 18;
    ensureSpace(boxH + 24);
    ctx.fillStyle = "#f9f5ef";
    ctx.strokeStyle = "#e5d8ca";
    ctx.lineWidth = 2;
    ctx.fillRect(MARGIN_X, y, CONTENT_W, boxH);
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, boxH);
    ctx.fillStyle = "#d35b37";
    ctx.fillRect(MARGIN_X, y, 8, boxH);

    ctx.fillStyle = "#b45309";
    ctx.font = `700 18px ${FONT_FAMILY}`;
    ctx.fillText("EXECUTIVE SUMMARY", MARGIN_X + 28, y + 34);

    ctx.fillStyle = "#1f2937";
    ctx.font = `500 22px ${FONT_FAMILY}`;
    let sy = y + 70;
    for (const sl of summaryLines) {
      ctx.fillText(sl, MARGIN_X + 28, sy);
      sy += 32;
    }
    y += boxH + 28;
  }

  for (const block of blocks) {
    if (block.type === "hr") {
      ensureSpace(24);
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, y + 8);
      ctx.lineTo(PAGE_W - MARGIN_X, y + 8);
      ctx.stroke();
      y += 28;
      continue;
    }

    if (block.type === "h1" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
      const size = block.type === "h1" ? 30 : block.type === "h2" ? 27 : 24;
      ctx.font = `700 ${size}px ${FONT_FAMILY}`;
      const lines = wrapCanvasText(ctx, stripInlineFormatting(block.text), CONTENT_W);
      ensureSpace(lines.length * (size + 10) + 22);
      y += 10;
      ctx.fillStyle = "#0b252a";
      for (const l of lines) {
        ctx.fillText(l, MARGIN_X, y);
        y += size + 10;
      }
      y += 8;
      continue;
    }

    if (block.type === "paragraph") {
      ctx.font = `400 22px ${FONT_FAMILY}`;
      const lines = wrapCanvasText(ctx, stripInlineFormatting(block.text), CONTENT_W);
      for (const l of lines) {
        ensureSpace(34);
        ctx.fillStyle = "#1f2937";
        ctx.fillText(l, MARGIN_X, y);
        y += 33;
      }
      y += 14;
      continue;
    }

    if (block.type === "quote") {
      ctx.font = `italic 21px ${FONT_FAMILY}`;
      const lines = wrapCanvasText(ctx, stripInlineFormatting(block.text), CONTENT_W - 36);
      ensureSpace(lines.length * 32 + 24);
      const qH = lines.length * 32 + 16;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(MARGIN_X, y - 16, CONTENT_W, qH);
      ctx.fillStyle = "#0b252a";
      ctx.fillRect(MARGIN_X, y - 16, 6, qH);
      ctx.fillStyle = "#334155";
      for (const l of lines) {
        ctx.fillText(l, MARGIN_X + 24, y + 8);
        y += 32;
      }
      y += 20;
      continue;
    }

    if (block.type === "bullets" || block.type === "numbers") {
      ctx.font = `400 22px ${FONT_FAMILY}`;
      block.items.forEach((item, idx) => {
        const prefix = block.type === "numbers" ? `${idx + 1}.` : "•";
        const lines = wrapCanvasText(ctx, stripInlineFormatting(item), CONTENT_W - 42);
        lines.forEach((l, lineIdx) => {
          ensureSpace(34);
          ctx.fillStyle = "#d35b37";
          if (lineIdx === 0) ctx.fillText(prefix, MARGIN_X + 8, y);
          ctx.fillStyle = "#1f2937";
          ctx.fillText(l, MARGIN_X + 40, y);
          y += 32;
        });
        y += 6;
      });
      y += 12;
      continue;
    }

    if (block.type === "code") {
      const codeLines = String(block.text || "").split("\n");
      ctx.font = `400 18px monospace`;
      const boxH = Math.max(48, codeLines.length * 26 + 24);
      ensureSpace(Math.min(boxH, 400));
      ctx.fillStyle = "#f3f4f6";
      ctx.fillRect(MARGIN_X, y - 14, CONTENT_W, boxH);
      ctx.fillStyle = "#111827";
      for (const cl of codeLines) {
        if (y > MAX_Y) createPage(false);
        ctx.fillText(cl.slice(0, 95), MARGIN_X + 18, y + 10);
        y += 26;
      }
      y += 24;
      continue;
    }

    if (block.type === "table" && block.headers.length > 0) {
      const colCount = block.headers.length;
      const colW = CONTENT_W / colCount;
      const drawRow = (cells, isHeader = false) => {
        ctx.font = `${isHeader ? "700" : "400"} 19px ${FONT_FAMILY}`;
        const wrappedCols = cells.map((c) => wrapCanvasText(ctx, c, colW - 20));
        const maxLines = Math.max(1, ...wrappedCols.map((w) => w.length));
        const rowH = maxLines * 28 + 20;
        ensureSpace(rowH + 6);
        ctx.fillStyle = isHeader ? "#0b252a" : "#ffffff";
        ctx.fillRect(MARGIN_X, y - 20, CONTENT_W, rowH);
        ctx.strokeStyle = "#d1d5db";
        ctx.lineWidth = 1;
        ctx.strokeRect(MARGIN_X, y - 20, CONTENT_W, rowH);

        wrappedCols.forEach((lines, cIdx) => {
          ctx.fillStyle = isHeader ? "#ffffff" : "#1f2937";
          lines.forEach((line, lIdx) => {
            ctx.fillText(line, MARGIN_X + cIdx * colW + 10, y + 4 + lIdx * 28);
          });
        });
        y += rowH;
      };
      drawRow(block.headers, true);
      for (const row of block.rows) {
        drawRow(row, false);
      }
      y += 22;
    }
  }

  if (Array.isArray(sources) && sources.length > 0) {
    ensureSpace(90);
    ctx.fillStyle = "#0b252a";
    ctx.font = `700 24px ${FONT_FAMILY}`;
    ctx.fillText("Verified Sources & References", MARGIN_X, y);
    y += 34;
    ctx.font = `400 18px ${FONT_FAMILY}`;
    sources.slice(0, 8).forEach((s, idx) => {
      ensureSpace(32);
      ctx.fillStyle = "#374151";
      ctx.fillText(`[${idx + 1}] ${s.title || s.publisher} — ${s.url}`.slice(0, 105), MARGIN_X, y);
      y += 28;
    });
  }

  // Stamp page numbers in footers
  pages.forEach((pageCanvas, pIdx) => {
    const pCtx = pageCanvas.getContext("2d");
    pCtx.fillStyle = "#9ca3af";
    pCtx.font = `400 16px ${FONT_FAMILY}`;
    pCtx.fillText("Generated with Indica AI Workspace", MARGIN_X, FOOTER_Y);
    pCtx.fillText(`Page ${pIdx + 1} of ${pages.length}`, PAGE_W - MARGIN_X - 110, FOOTER_Y);
  });

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pages.forEach((pageCanvas, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = pageCanvas.toDataURL("image/jpeg", 0.92);
    pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
  });
  return pdf;
}

/**
 * Exports any Indica answer or generated document as a styled A4 PDF.
 * Automatically picks crisp vector PDF for Latin scripts or Unicode canvas-PDF for Indic scripts.
 */
export function exportToPdf({
  title = "Indica AI Document",
  subtitle = "",
  content = "",
  executiveSummary = "",
  sources = [],
  category = "",
  fileName,
}) {
  const isResume = String(category || "").toLowerCase() === "resume_cv";
  const normalizedTitle = isResume ? normalizeResumeText(title) : title;
  const normalizedSubtitle = isResume ? normalizeResumeText(subtitle) : subtitle;
  const normalizedSummary = isResume ? normalizeResumeText(executiveSummary) : executiveSummary;
  const parsedBlocks = parseDocBlocks(content);
  const blocks = isResume ? normalizeResumeBlocks(parsedBlocks) : parsedBlocks;
  const fullText = `${normalizedTitle}\n${normalizedSubtitle}\n${normalizedSummary}\n${content}`;

  if (isResume && !containsNonLatinScript(fullText)) {
    return buildResumePdf({
      title: normalizedTitle,
      executiveSummary: normalizedSummary,
      blocks,
      fileName,
    });
  }

  const outputName = `${sanitizeFileName(fileName || normalizedTitle)}.pdf`;

  if (containsNonLatinScript(fullText)) {
    const indicPdf = buildIndicCanvasPdf({
      title: normalizedTitle,
      subtitle: normalizedSubtitle,
      executiveSummary: normalizedSummary,
      blocks,
      sources,
      category,
    });
    indicPdf.save(outputName);
    return outputName;
  }

  // Pure Latin/English -> crisp selectable vector PDF via jsPDF + jspdf-autotable
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const maxWidth = pageWidth - marginX * 2;
  let y = 18;

  const paintHeaderStrip = () => {
    doc.setFillColor(11, 37, 42);
    doc.rect(0, 0, pageWidth, 3, "F");
    doc.setFillColor(211, 91, 55);
    doc.rect(0, 3, pageWidth, 0.9, "F");
  };

  const ensureSpace = (needed = 12) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      paintHeaderStrip();
      y = 18;
    }
  };

  paintHeaderStrip();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(211, 91, 55);
  const badge = category
    ? `INDICA STUDIO  •  ${String(category).replace(/_/g, " ").toUpperCase()}`
    : "INDICA AI DOCUMENT";
  doc.text(badge, marginX, y);
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(11, 37, 42);
  const titleLines = doc.splitTextToSize(stripInlineFormatting(normalizedTitle), maxWidth);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 7.2 + 2;

  if (normalizedSubtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(107, 114, 128);
    doc.text(stripInlineFormatting(normalizedSubtitle), marginX, y);
    y += 5;
  }

  doc.setDrawColor(229, 231, 235);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 8;

  if (normalizedSummary) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const sumLines = doc.splitTextToSize(stripInlineFormatting(normalizedSummary), maxWidth - 10);
    const boxH = 10 + sumLines.length * 5;
    ensureSpace(boxH + 6);
    doc.setFillColor(249, 245, 239);
    doc.setDrawColor(229, 216, 202);
    doc.roundedRect(marginX, y, maxWidth, boxH, 2, 2, "FD");
    doc.setFillColor(211, 91, 55);
    doc.rect(marginX, y, 1.5, boxH, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9);
    doc.text("EXECUTIVE SUMMARY", marginX + 5, y + 6);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.8);
    doc.setTextColor(31, 41, 55);
    doc.text(sumLines, marginX + 5, y + 11.5);
    y += boxH + 7;
  }

  for (const block of blocks) {
    if (block.type === "hr") {
      ensureSpace(6);
      doc.setDrawColor(229, 231, 235);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 6;
      continue;
    }

    if (block.type === "h1" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
      const fSize = block.type === "h1" ? 13.5 : block.type === "h2" ? 12 : 10.8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fSize);
      const lines = doc.splitTextToSize(stripInlineFormatting(block.text), maxWidth);
      ensureSpace(lines.length * 6 + 6);
      y += 2;
      doc.setTextColor(11, 37, 42);
      doc.text(lines, marginX, y);
      y += lines.length * (fSize * 0.46) + 3;
      continue;
    }

    if (block.type === "paragraph") {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.2);
      doc.setTextColor(31, 41, 55);
      const lines = doc.splitTextToSize(stripInlineFormatting(block.text), maxWidth);
      for (const l of lines) {
        ensureSpace(6);
        doc.text(l, marginX, y);
        y += 5.2;
      }
      y += 3;
      continue;
    }

    if (block.type === "quote") {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(stripInlineFormatting(block.text), maxWidth - 8);
      const qH = lines.length * 5.2 + 4;
      ensureSpace(qH + 4);
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y - 3.5, maxWidth, qH, "F");
      doc.setFillColor(11, 37, 42);
      doc.rect(marginX, y - 3.5, 1.2, qH, "F");
      doc.setTextColor(51, 65, 85);
      doc.text(lines, marginX + 4.5, y + 1);
      y += qH + 3;
      continue;
    }

    if (block.type === "bullets" || block.type === "numbers") {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      block.items.forEach((item, idx) => {
        const prefix = block.type === "numbers" ? `${idx + 1}.` : "•";
        const lines = doc.splitTextToSize(stripInlineFormatting(item), maxWidth - 8);
        lines.forEach((l, li) => {
          ensureSpace(6);
          if (li === 0) {
            doc.setTextColor(211, 91, 55);
            doc.text(prefix, marginX + 1.5, y);
          }
          doc.setTextColor(31, 41, 55);
          doc.text(l, marginX + 7.5, y);
          y += 5.1;
        });
        y += 1.2;
      });
      y += 2.5;
      continue;
    }

    if (block.type === "code") {
      doc.setFont("courier", "normal");
      doc.setFontSize(8.5);
      const codeLines = String(block.text || "").split("\n");
      const blockH = Math.min(codeLines.length * 4.5 + 6, 120);
      ensureSpace(blockH + 4);
      doc.setFillColor(243, 244, 246);
      doc.rect(marginX, y - 3, maxWidth, blockH, "F");
      doc.setTextColor(17, 24, 39);
      for (const cl of codeLines) {
        if (y > pageHeight - 20) {
          doc.addPage();
          paintHeaderStrip();
          y = 18;
        }
        doc.text(cl.slice(0, 92), marginX + 3, y + 1);
        y += 4.5;
      }
      y += 5;
      continue;
    }

    if (block.type === "table" && block.headers.length > 0) {
      ensureSpace(22);
      autoTable(doc, {
        startY: y,
        head: [block.headers],
        body: block.rows,
        margin: { left: marginX, right: marginX },
        styles: { font: "helvetica", fontSize: 9, cellPadding: 2.5, textColor: [31, 41, 55] },
        headStyles: { fillColor: [11, 37, 42], textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: [249, 250, 251] },
      });
      y = (doc.lastAutoTable?.finalY || y + 20) + 6;
    }
  }

  if (Array.isArray(sources) && sources.length > 0) {
    ensureSpace(18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(11, 37, 42);
    doc.text("Verified Sources & References", marginX, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    sources.slice(0, 8).forEach((s, idx) => {
      ensureSpace(8);
      const line = doc.splitTextToSize(`[${idx + 1}] ${s.title || s.publisher} — ${s.url}`, maxWidth);
      doc.text(line, marginX, y);
      y += line.length * 4.2 + 1;
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text("Generated with Indica AI Workspace", marginX, pageHeight - 9);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX - 18, pageHeight - 9);
  }

  doc.save(outputName);
  return outputName;
}

function buildTextRuns(rawText = "") {
  const cleaned = String(rawText || "");
  const parts = cleaned.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
  return parts
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
        return new TextRun({ text: part.slice(2, -2), bold: true });
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
        return new TextRun({ text: part.slice(1, -1), italics: true });
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
        return new TextRun({ text: part.slice(1, -1), font: "Consolas" });
      }
      return new TextRun({ text: part });
    });
}

/**
 * Exports any Indica answer or generated document as a native, editable Word (.docx) file.
 * Full UTF-8 support for Hindi, Bengali, Tamil, Marathi, English, and all 22+ Indian languages.
 */
export async function exportToDocx({
  title = "Indica AI Document",
  subtitle = "",
  content = "",
  executiveSummary = "",
  sources = [],
  category = "",
  fileName,
}) {
  const blocks = parseDocBlocks(content);
  const children = [];

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: category
            ? `INDICA STUDIO  •  ${String(category).replace(/_/g, " ").toUpperCase()}`
            : "INDICA AI DOCUMENT",
          bold: true,
          size: 18,
          color: "D35B37",
        }),
      ],
      spacing: { after: 100 },
    })
  );

  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [
        new TextRun({
          text: stripInlineFormatting(title),
          bold: true,
          size: 38,
          color: "0B252A",
        }),
      ],
      spacing: { after: 80 },
    })
  );

  if (subtitle) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: stripInlineFormatting(subtitle),
            size: 20,
            color: "6B7280",
          }),
        ],
        spacing: { after: 220 },
        border: {
          bottom: { color: "E5E7EB", size: 6, style: BorderStyle.SINGLE },
        },
      })
    );
  }

  if (executiveSummary) {
    children.push(
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: "F9F5EF" },
        border: {
          left: { color: "D35B37", size: 24, style: BorderStyle.SINGLE },
        },
        children: [
          new TextRun({ text: "EXECUTIVE SUMMARY: ", bold: true, color: "B45309", size: 20 }),
          new TextRun({ text: stripInlineFormatting(executiveSummary), color: "1F2937", size: 21 }),
        ],
        spacing: { before: 140, after: 240 },
      })
    );
  }

  for (const block of blocks) {
    if (block.type === "hr") {
      children.push(
        new Paragraph({
          text: "",
          border: { bottom: { color: "E5E7EB", size: 6, style: BorderStyle.SINGLE } },
          spacing: { before: 120, after: 120 },
        })
      );
      continue;
    }

    if (block.type === "h1" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
      const level =
        block.type === "h1"
          ? HeadingLevel.HEADING_1
          : block.type === "h2"
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3;
      children.push(
        new Paragraph({
          heading: level,
          children: [new TextRun({ text: stripInlineFormatting(block.text), bold: true, color: "0B252A" })],
          spacing: { before: 200, after: 100 },
        })
      );
      continue;
    }

    if (block.type === "paragraph") {
      children.push(
        new Paragraph({
          children: buildTextRuns(block.text),
          spacing: { after: 140 },
        })
      );
      continue;
    }

    if (block.type === "quote") {
      children.push(
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: "F8FAFC" },
          border: { left: { color: "0B252A", size: 18, style: BorderStyle.SINGLE } },
          children: [new TextRun({ text: stripInlineFormatting(block.text), italics: true, color: "334155" })],
          spacing: { before: 100, after: 140 },
        })
      );
      continue;
    }

    if (block.type === "bullets") {
      for (const item of block.items) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: buildTextRuns(item),
            spacing: { after: 70 },
          })
        );
      }
      continue;
    }

    if (block.type === "numbers") {
      block.items.forEach((item, idx) => {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `${idx + 1}. `, bold: true, color: "D35B37" }), ...buildTextRuns(item)],
            spacing: { after: 70 },
          })
        );
      });
      continue;
    }

    if (block.type === "code") {
      children.push(
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: "F3F4F6" },
          children: [new TextRun({ text: block.text, font: "Consolas", size: 19 })],
          spacing: { before: 100, after: 140 },
        })
      );
      continue;
    }

    if (block.type === "table" && block.headers.length > 0) {
      const tableRows = [
        new TableRow({
          children: block.headers.map(
            (h) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: "0B252A" },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: h, bold: true, color: "FFFFFF", size: 20 })],
                  }),
                ],
              })
          ),
        }),
        ...block.rows.map(
          (row) =>
            new TableRow({
              children: row.map(
                (cell) =>
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20 })] })],
                  })
              ),
            })
        ),
      ];

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: tableRows,
        })
      );
      children.push(new Paragraph({ text: "", spacing: { after: 160 } }));
    }
  }

  if (Array.isArray(sources) && sources.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: "Verified Sources & References", bold: true, color: "0B252A" })],
        spacing: { before: 240, after: 100 },
      })
    );
    sources.slice(0, 8).forEach((s, idx) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `[${idx + 1}] ${s.title || s.publisher} — ${s.url}`,
              size: 19,
              color: "4B5563",
            }),
          ],
          spacing: { after: 60 },
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const outputName = `${sanitizeFileName(fileName || title)}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = outputName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return outputName;
}

export function downloadImageDataUrl(dataUrl, baseName = "indica-studio-image") {
  if (!dataUrl || typeof window === "undefined") return;
  const ext = dataUrl.includes("image/png") ? "png" : "jpg";
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${sanitizeFileName(baseName)}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
