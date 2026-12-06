"use client";

import React from "react";
import {
    Activity,
    Award,
    Briefcase,
    CheckCircle2,
    FileDown,
    FileText,
    GraduationCap,
    Pill,
    Receipt,
    ShieldAlert,
    ShieldCheck,
    Sparkles,
    Stethoscope,
} from "lucide-react";

const THEME_CONFIG = {
    resume_cv: {
        themeClass: "dtpl-theme-resume",
        kicker: "Executive Resume Profile",
        Icon: Briefcase,
        metricsTitle: "Core Skills & Tech Stack",
        recTitle: "ATS & Recruiter Upgrade Playbook",
    },
    medical_report: {
        themeClass: "dtpl-theme-medical",
        kicker: "Clinical Lab Report Summary",
        Icon: Stethoscope,
        metricsTitle: "Lab Biomarkers & Reference Ranges",
        recTitle: "Lifestyle, Diet & Doctor Questions",
    },
    prescription: {
        themeClass: "dtpl-theme-medical",
        kicker: "Clinical Prescription Schedule",
        Icon: Pill,
        metricsTitle: "Prescribed Medications & Dosage",
        recTitle: "Care Guidance & Safety Notes",
    },
    invoice_bill: {
        themeClass: "dtpl-theme-invoice",
        kicker: "Financial Invoice & Tax Ledger",
        Icon: Receipt,
        metricsTitle: "Itemized Charges & Breakdown",
        recTitle: "Payment & Tax Takeaways",
    },
    academic_marksheet: {
        themeClass: "dtpl-theme-academic",
        kicker: "Academic Scorecard & Transcript",
        Icon: GraduationCap,
        metricsTitle: "Subject-Wise Marks & Grades",
        recTitle: "Academic Highlights & Next Steps",
    },
    id_document: {
        themeClass: "dtpl-theme-doc",
        kicker: "Verified Identity Record",
        Icon: ShieldCheck,
        metricsTitle: "Extracted Record Fields",
        recTitle: "Verification Notes",
    },
    general_document: {
        themeClass: "dtpl-theme-doc",
        kicker: "Structured Document Overview",
        Icon: FileText,
        metricsTitle: "Key Extracted Fields",
        recTitle: "Key Actions & Takeaways",
    },
};

function getInitials(name = "") {
    const words = String(name || "")
        .replace(/[^a-zA-Z0-9\s]/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (words.length === 0) return "IN";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function getMetricStatusLabel(status, type) {
    if (type === "resume_cv") return status === "normal" ? "Verified" : "Core";
    if (type === "prescription") return "Rx";
    if (type === "invoice_bill") return "Line";
    if (type === "academic_marksheet") return status === "high" ? "High" : status === "low" ? "Focus" : "Pass";
    switch (status) {
        case "normal":
            return "Normal";
        case "high":
            return "High";
        case "low":
            return "Low";
        case "critical":
            return "Attention";
        default:
            return "Info";
    }
}

export const DocumentTemplateShowcase = React.memo(function DocumentTemplateShowcase({
    template,
    answerText = "",
    languageLabel = "",
    onExportDoc,
    sources = [],
}) {
    if (!template || typeof template !== "object") return null;

    const type = template.type || "general_document";
    const cfg = THEME_CONFIG[type] || THEME_CONFIG.general_document;
    const HeaderIcon = cfg.Icon;

    const highlights = Array.isArray(template.highlights) ? template.highlights : [];
    const metrics = Array.isArray(template.metrics) ? template.metrics : [];
    const sections = Array.isArray(template.sections) ? template.sections : [];
    const recommendations = Array.isArray(template.recommendations) ? template.recommendations : [];

    const isResume = type === "resume_cv";
    const isMedical = type === "medical_report" || type === "prescription";
    const showTabularMetrics = metrics.length > 0 && !isResume;

    const exportPayload = {
        title: template.title || "Indica Document",
        subtitle: `${cfg.kicker}${languageLabel ? ` • ${languageLabel}` : ""}`,
        content: answerText || sections.map((s) => `## ${s.heading}\n${s.items.map((i) => `- ${i}`).join("\n")}`).join("\n\n"),
        sources,
        category: type,
    };

    return (
        <section className={`dtpl-card ${cfg.themeClass}`} aria-label={cfg.kicker}>
            {/* Top Branded Template Masthead */}
            <header className="dtpl-header">
                <div className="dtpl-header-left">
                    {isResume ? (
                        <div className="dtpl-avatar-monogram" aria-hidden="true">
                            {getInitials(template.title)}
                        </div>
                    ) : (
                        <div className="dtpl-icon-badge" aria-hidden="true">
                            <HeaderIcon size={18} strokeWidth={2} />
                        </div>
                    )}
                    <div className="dtpl-title-stack">
                        <span className="dtpl-kicker">
                            {type === "medical_report" ? <Activity size={11} /> : isResume ? <Award size={11} /> : <Sparkles size={11} />}
                            <span>{cfg.kicker}</span>
                        </span>
                        <h3 className="dtpl-title">{template.title || "Structured Overview"}</h3>
                        {template.subtitle && <p className="dtpl-subtitle">{template.subtitle}</p>}
                    </div>
                </div>

                <div className="dtpl-header-right">
                    {template.statusBadge && (
                        <span className={`dtpl-status-pill tone-${template.statusTone || "info"}`}>
                            <span className="dtpl-status-dot" aria-hidden="true" />
                            <span>{template.statusBadge}</span>
                        </span>
                    )}

                    {onExportDoc && (answerText || sections.length > 0) && (
                        <div className="dtpl-export-pills">
                            <button
                                type="button"
                                className="dtpl-mini-export-btn"
                                onClick={() => void onExportDoc("pdf", exportPayload)}
                                title="Export formatted PDF"
                            >
                                <FileDown size={12} />
                                <span>PDF</span>
                            </button>
                            <button
                                type="button"
                                className="dtpl-mini-export-btn"
                                onClick={() => void onExportDoc("docx", exportPayload)}
                                title="Export editable Word (.docx)"
                            >
                                <FileText size={12} />
                                <span>DOCX</span>
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Quick-Scan Highlights KPI Strip */}
            {highlights.length > 0 && (
                <div className="dtpl-highlights-grid">
                    {highlights.map((h, idx) => (
                        <div key={`${h.label}-${idx}`} className="dtpl-highlight-box">
                            <span className="dtpl-highlight-label">{h.label}</span>
                            <strong className="dtpl-highlight-value">{h.value}</strong>
                        </div>
                    ))}
                </div>
            )}

            {/* Skills Pill Matrix (Resume) OR Clinical/Financial/Academic Parameter Table */}
            {isResume && metrics.length > 0 && (
                <div className="dtpl-block">
                    <div className="dtpl-block-heading">{cfg.metricsTitle}</div>
                    <div className="dtpl-skills-cloud">
                        {metrics.map((m, idx) => (
                            <span key={`${m.name}-${idx}`} className="dtpl-skill-pill">
                                <span className="dtpl-skill-name">{m.name}</span>
                                {(m.reference || m.value) && (
                                    <span className="dtpl-skill-cat">{m.reference || m.value}</span>
                                )}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {showTabularMetrics && (
                <div className="dtpl-block">
                    <div className="dtpl-block-heading">{cfg.metricsTitle}</div>
                    <div className="dtpl-metrics-table-wrap">
                        <table className="dtpl-metrics-table">
                            <thead>
                                <tr>
                                    <th>{type === "invoice_bill" ? "Item" : type === "academic_marksheet" ? "Subject" : "Parameter"}</th>
                                    <th>{type === "invoice_bill" ? "Amount" : type === "academic_marksheet" ? "Score" : "Observed"}</th>
                                    <th>{type === "invoice_bill" ? "Qty / Notes" : type === "academic_marksheet" ? "Grade / Max" : "Reference"}</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {metrics.map((m, idx) => (
                                    <tr key={`${m.name}-${idx}`}>
                                        <td className="dtpl-cell-name">{m.name}</td>
                                        <td className="dtpl-cell-value">{m.value || "—"}</td>
                                        <td className="dtpl-cell-ref">{m.reference || "—"}</td>
                                        <td>
                                            <span className={`dtpl-row-badge status-${m.status || "info"}`}>
                                                {getMetricStatusLabel(m.status, type)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Structured Timeline / Section Cards */}
            {sections.length > 0 && (
                <div className={`dtpl-sections-grid ${sections.length === 1 ? "single-col" : ""}`}>
                    {sections.map((sec, sIdx) => (
                        <div key={`${sec.heading}-${sIdx}`} className="dtpl-section-card">
                            <h4 className="dtpl-section-title">{sec.heading}</h4>
                            <ul className="dtpl-section-list">
                                {sec.items.map((item, iIdx) => (
                                    <li key={iIdx}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}

            {/* Actionable Playbook / Recommendations */}
            {recommendations.length > 0 && (
                <div className="dtpl-rec-box">
                    <div className="dtpl-rec-heading">
                        <CheckCircle2 size={14} />
                        <span>{cfg.recTitle}</span>
                    </div>
                    <ul className="dtpl-rec-list">
                        {recommendations.map((rec, rIdx) => (
                            <li key={rIdx}>{rec}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Clinical Safety Disclaimer Footer for Health Reports / Prescriptions */}
            {isMedical && (
                <div className="dtpl-medical-disclaimer">
                    <ShieldAlert size={13} />
                    <span>AI-assisted visual &amp; OCR summary for educational reference only. Always consult a licensed doctor before making medical decisions.</span>
                </div>
            )}
        </section>
    );
});
