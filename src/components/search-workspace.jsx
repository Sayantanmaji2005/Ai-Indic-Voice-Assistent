"use client";
import React, { useEffect, useMemo, useRef, useState, memo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
    Activity,
    ArrowUpRight,
    Check,
    CheckCircle2,
    AudioWaveform,
    ChevronDown,
    ChevronRight,
    CircleHelp,
    Compass,
    Copy,
    Cpu,
    Download,
    ExternalLink,
    FileDown,
    FileText,
    Globe2,
    Home,
    Image as ImageIcon,
    Languages,
    Layers,
    LoaderCircle,
    Mic,
    MoreHorizontal,
    Newspaper,
    PanelLeftClose,
    Pause,
    Play,
    Plus,
    Radio,
    RefreshCw,
    Search,
    Send,
    ShieldCheck,
    SlidersHorizontal,
    Sparkles,
    Square,
    Volume2,
    Wand2,
    X,
    Zap,
    ScanLine,
    TrendingUp,
    Briefcase,
    Stethoscope,
    Pill,
    Receipt,
    GraduationCap,
} from "lucide-react";
import { IndicaApiClient } from "@/lib/api-client";
import { detectLanguage, languageByCode, languages } from "@/lib/languages";
import { exportToPdf, exportToDocx, downloadImageDataUrl } from "@/lib/doc-generator";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useAuth } from "@/lib/auth-context";
import { UserProfileMenu } from "@/components/user-profile-menu";
import { ChatGptSidebar } from "@/components/chatgpt-sidebar";
import { LanguageSelectDropdown } from "@/components/language-select-dropdown";
import { ConversationActionMenu } from "@/components/conversation-action-menu";
import { DeleteChatModal } from "@/components/delete-chat-modal";
import { analyzeAcousticDNA } from "@/lib/voice-cloning";
import { DocumentTemplateShowcase } from "@/components/document-template-showcase";
import { extractPersonalMemoryUpdates } from "@/lib/live-brain";

function LiquidModePill({ children, baseClass = "search-mode-pill", className = "", onClick, title, ...props }) {
  const btnRef = useRef(null);
  const textRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const handleMouseEnter = () => {
    setHovered(true);
  };

  const handleMouseMove = (e) => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    btn.style.setProperty("--tx", `${(x * 0.45).toFixed(1)}px`);
    btn.style.setProperty("--ty", `${(y * 0.45).toFixed(1)}px`);
    if (textRef.current) {
      textRef.current.style.transform = `translate3d(${(x * 0.12).toFixed(1)}px, ${(y * 0.12).toFixed(1)}px, 0)`;
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    const btn = btnRef.current;
    if (!btn) return;
    btn.style.setProperty("--tx", "0px");
    btn.style.setProperty("--ty", "0px");
    if (textRef.current) {
      textRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={onClick}
      title={title}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${baseClass} t-liquid-btn ${hovered ? "is-liquid-hover" : ""} ${className}`.trim()}
      {...props}
    >
      <span ref={textRef} className="t-text search-mode-pill-content">
        {children}
      </span>
      <span className="t-blob-container" aria-hidden="true">
        <span className="t-blob t-blob-base" />
        <span className="t-blob t-blob-1" />
        <span className="t-blob t-blob-2" />
        <span className="t-blob t-blob-3" />
        <span className="t-blob t-blob-4" />
      </span>
    </button>
  );
}

const TRANSLATE_TARGET_LANGUAGES = languages.filter((l) => l.code !== "auto");

function TranslateDropdownControl({
  messageKey,
  text,
  isOpen,
  onToggleOpen,
  translationEntry,
  triggerClassName = "saved-mini-btn",
  iconSize = 13,
}) {
  const isLoading = Boolean(translationEntry?.loading);
  const activeLangCode = translationEntry?.targetLang || "";
  const activeLang = activeLangCode ? languageByCode(activeLangCode) : null;

  return (
    <button
      type="button"
      className={`${triggerClassName} translate-trigger-btn ${activeLangCode ? "has-translation" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onToggleOpen(messageKey, text);
      }}
      disabled={isLoading}
      title="Choose language to translate this response"
      aria-expanded={isOpen}
      aria-haspopup="dialog"
    >
      {isLoading ? (
        <LoaderCircle size={iconSize} className="spin" />
      ) : (
        <Languages size={iconSize} />
      )}
      <span>
        {isLoading
          ? "Translating..."
          : activeLang
          ? activeLang.label
          : "Translate"}
      </span>
      <ChevronDown size={11} className={`translate-chevron ${isOpen ? "rotated" : ""}`} />
    </button>
  );
}

function TranslateLanguageModal({
  target,
  activeLangCode = "",
  onClose,
  onSelectLanguage,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!target) {
      setSearchTerm("");
      return;
    }
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [target, onClose]);

  if (!target) return null;

  const q = searchTerm.trim().toLowerCase();
  const filteredLanguages = q
    ? TRANSLATE_TARGET_LANGUAGES.filter(
        (l) =>
          l.label.toLowerCase().includes(q) ||
          l.nativeLabel.toLowerCase().includes(q) ||
          l.script.toLowerCase().includes(q) ||
          l.code.toLowerCase().includes(q)
      )
    : TRANSLATE_TARGET_LANGUAGES;

  return (
    <div
      className="translate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Translate response to language"
      onClick={onClose}
    >
      <div className="translate-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="translate-modal-header">
          <div className="translate-modal-title-group">
            <span className="translate-modal-icon-badge" aria-hidden="true">
              <Languages size={17} strokeWidth={2} />
            </span>
            <div>
              <h3 className="translate-modal-title">Translate Response</h3>
              <p className="translate-modal-subtitle">
                Pick a language — translation appears right below this reply
              </p>
            </div>
          </div>
          <button
            type="button"
            className="translate-modal-close-btn"
            onClick={onClose}
            aria-label="Close translation popup"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="translate-modal-search-wrap">
          <Search size={14} className="translate-modal-search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search language (Hindi, বাংলা, Tamil, Marathi, English...)"
            className="translate-modal-search-input"
          />
          {searchTerm && (
            <button
              type="button"
              className="translate-modal-clear-btn"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="translate-modal-grid" role="listbox" aria-label="Target languages">
          {filteredLanguages.length === 0 ? (
            <div className="translate-modal-empty">No matching language found.</div>
          ) : (
            filteredLanguages.map((lang) => {
              const isSelected = activeLangCode === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`translate-modal-lang-card ${isSelected ? "selected" : ""}`}
                  onClick={() => onSelectLanguage(target.messageKey, target.text, lang.code)}
                >
                  <div className="translate-modal-lang-main">
                    <span className="translate-modal-lang-native">{lang.nativeLabel}</span>
                    <span className="translate-modal-lang-en">{lang.label}</span>
                  </div>
                  <div className="translate-modal-lang-right">
                    <span className="translate-modal-lang-script">{lang.script}</span>
                    {isSelected && <Check size={14} strokeWidth={2.5} className="translate-lang-check" />}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function InlineTranslatedBlock({
  messageKey,
  originalText,
  entry,
  onRetry,
  onDismiss,
  onSpeak,
  isSpeaking,
  onCopy,
}) {
  const [localCopied, setLocalCopied] = useState(false);

  if (!entry || (!entry.loading && !entry.text && !entry.error)) {
    return null;
  }

  const langMeta = languageByCode(entry.targetLang || "hi");
  const isRtl = langMeta.direction === "rtl";

  return (
    <div className="inline-translation-card" role="region" aria-label={`Translated to ${langMeta.label}`}>
      <div className="inline-translation-header">
        <div className="inline-translation-badge">
          <Languages size={13} />
          <span>
            {langMeta.nativeLabel} ({langMeta.label})
          </span>
        </div>

        <div className="inline-translation-actions">
          {entry.text && (
            <>
              <button
                type="button"
                className="inline-trans-mini-btn"
                onClick={() => onSpeak?.(entry.text, entry.targetLang)}
                title={`Listen in ${langMeta.label}`}
              >
                <Volume2 size={12} />
                <span>{isSpeaking ? "Pause" : "Listen"}</span>
              </button>
              <button
                type="button"
                className="inline-trans-mini-btn"
                onClick={() => {
                  onCopy?.(entry.text);
                  setLocalCopied(true);
                  setTimeout(() => setLocalCopied(false), 1800);
                }}
                title="Copy translated text"
              >
                {localCopied ? <Check size={12} color="#059669" /> : <Copy size={12} />}
                <span>{localCopied ? "Copied" : "Copy"}</span>
              </button>
            </>
          )}
          <button
            type="button"
            className="inline-trans-close-btn"
            onClick={() => onDismiss?.(messageKey)}
            title="Hide translation"
            aria-label="Hide translation"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div className="inline-translation-body" dir={isRtl ? "rtl" : "ltr"}>
        {entry.loading ? (
          <div className="inline-translation-loading">
            <LoaderCircle size={14} className="spin" />
            <span>Translating response into {langMeta.nativeLabel}...</span>
          </div>
        ) : entry.error ? (
          <div className="inline-translation-error">
            <span>{entry.error}</span>
            <button
              type="button"
              className="inline-trans-mini-btn"
              onClick={() => onRetry?.(messageKey, originalText, entry.targetLang)}
            >
              Retry
            </button>
          </div>
        ) : (
          <FormattedAnswer text={entry.text} />
        )}
      </div>
    </div>
  );
}

// Precomputed 3D AI Atomic Molecule Sphere for Chat Workspace Background (120 FPS Zero-GC)
const WORKSPACE_RAINBOW_PARTICLES = (() => {
    const pts = [];
    let seed = 424291;
    const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    const assignRainbowColorIdx = (lon, lat, r) => {
        const band = ((lon / (Math.PI * 2)) + lat * 0.18 + r * 0.08) % 1;
        return Math.floor(((band + 1) % 1) * 6) % 6;
    };

    // 1. Complete 3D Atomic Molecule Shell (1,100 crisp molecules)
    const shellCount = 1100;
    for (let i = 0; i < shellCount; i++) {
        const y = 1 - (i / (shellCount - 1)) * 2;
        const rBase = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i + (rand() - 0.5) * 0.14;
        const radialDepth = 0.87 + rand() * 0.15;
        const lat = Math.asin(Math.max(-1, Math.min(1, y)));
        const lon = theta % (Math.PI * 2);
        const rVal = rand();
        pts.push({
            x: Math.cos(theta) * rBase * radialDepth,
            y: y * radialDepth,
            z: Math.sin(theta) * rBase * radialDepth,
            lat,
            lon,
            phase: rand() * Math.PI * 2,
            size: 1.9 + rand() * 1.4,
            isDense: false,
            isFlow: false,
            colorMix: rand(),
            colorIdx: assignRainbowColorIdx(lon, lat, rVal),
        });
    }

    // 2. Asymmetric Dense Atomic Core Crescent Cluster (720 molecules — orbits visibly across sphere)
    const denseCount = 720;
    for (let i = 0; i < denseCount; i++) {
        const angleBias = (rand() + rand() - 1) * 1.2;
        const theta = angleBias + (rand() - 0.5) * 0.45;
        const yRaw = (rand() + rand() - 1) * 0.92;
        const phi = Math.asin(Math.max(-1, Math.min(1, yRaw)));
        const cosPhi = Math.cos(phi);
        const radialShell = 0.74 + Math.pow(rand(), 0.68) * 0.28;
        const rVal = rand();
        pts.push({
            x: Math.cos(theta) * cosPhi * radialShell,
            y: Math.sin(phi) * radialShell,
            z: Math.sin(theta) * cosPhi * radialShell,
            lat: phi,
            lon: theta,
            phase: rand() * Math.PI * 2,
            size: 2.1 + rand() * 1.65,
            isDense: true,
            isFlow: false,
            colorMix: rand(),
            colorIdx: assignRainbowColorIdx(theta, phi, rVal),
        });
    }

    // 3. Outward-and-Back Breathing Atomic Rim Molecules (340 molecules matching landing page rhythm)
    const flowCount = 340;
    for (let j = 0; j < flowCount; j++) {
        const theta = rand() * Math.PI * 2;
        const phi = Math.asin(Math.max(-1, Math.min(1, (rand() - 0.5) * 1.96)));
        const cosPhi = Math.cos(phi);
        const rVal = rand();
        pts.push({
            x: Math.cos(theta) * cosPhi,
            y: Math.sin(phi),
            z: Math.sin(theta) * cosPhi,
            lat: phi,
            lon: theta,
            phase: rand() * Math.PI * 2,
            size: 1.7 + rand() * 1.35,
            isDense: false,
            isFlow: true,
            colorMix: rand(),
            colorIdx: assignRainbowColorIdx(theta, phi, rVal),
        });
    }

    return pts;
})();

const WORKSPACE_RAINBOW_MOTES = (() => {
    let seed = 883421;
    const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    return Array.from({ length: 20 }, (_, i) => ({
        startX: 0.14 + rand() * 0.72,
        startY: 0.72 + rand() * 0.22,
        startDriftX: (rand() - 0.5) * 0.35,
        endAngle: Math.PI * (0.08 + rand() * 0.84),
        endRadius: 0.8 + rand() * 0.22,
        endDriftX: (rand() - 0.5) * 0.75,
        endDriftY: rand() * 0.42,
        phase: rand(),
        speed: 0.085 + rand() * 0.06,
        size: 1.35 + rand() * 1.4,
        alpha: 0.32 + rand() * 0.38,
        colorIdx: i % 6,
    }));
})();

function createWorkspaceMoleculeSprite(rgbStr) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const g = c.getContext("2d");
    if (!g) return null;
    // Solid crisp core (0..45%) + smooth luminous halo so molecules NEVER vanish from subpixel filtering
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 15);
    grad.addColorStop(0, `rgba(${rgbStr}, 1)`);
    grad.addColorStop(0.45, `rgba(${rgbStr}, 0.96)`);
    grad.addColorStop(0.76, `rgba(${rgbStr}, 0.45)`);
    grad.addColorStop(1, `rgba(${rgbStr}, 0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(16, 16, 15, 0, Math.PI * 2);
    g.fill();
    return c;
}

const WorkspaceRainbowMoleculeCanvas = memo(function WorkspaceRainbowMoleculeCanvas({ isChatActive = false }) {
    const canvasRef = useRef(null);
    const isChatActiveRef = useRef(isChatActive);
    useEffect(() => {
        isChatActiveRef.current = isChatActive;
    }, [isChatActive]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || typeof window === "undefined") return;
        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) return;

        const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        let rafId = null;
        let width = 0;
        let height = 0;
        let dpr = 1;

        // Crisp high-contrast AI obsidian-graphite core + rich saturated Google/Rainbow chromatic molecule sprites
        const darkCoreSprite = createWorkspaceMoleculeSprite("14, 22, 34");
        const rainbowSprites = [
            createWorkspaceMoleculeSprite("225, 72, 42"),   // Rich Coral Red-Orange
            createWorkspaceMoleculeSprite("217, 119, 6"),   // Rich Golden Amber
            createWorkspaceMoleculeSprite("16, 155, 92"),   // Rich Emerald Green
            createWorkspaceMoleculeSprite("14, 145, 200"),  // Rich Cyan Sky
            createWorkspaceMoleculeSprite("37, 99, 235"),   // Rich Sapphire Blue
            createWorkspaceMoleculeSprite("109, 40, 217"),  // Rich Violet Indigo
        ].filter(Boolean);

        const count = WORKSPACE_RAINBOW_PARTICLES.length;
        const dispX = new Float32Array(count);
        const dispY = new Float32Array(count);
        const velX = new Float32Array(count);
        const velY = new Float32Array(count);

        const pointer = { x: -9999, y: -9999, active: false, strength: 0 };
        const workspaceEl = canvas.closest(".workspace") || canvas.parentElement;

        const updatePointer = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = clientX - rect.left;
            pointer.y = clientY - rect.top;
            pointer.active = true;
        };

        const handlePointerMove = (e) => updatePointer(e.clientX, e.clientY);
        const handlePointerLeave = () => { pointer.active = false; };
        const handleTouchMove = (e) => {
            const touch = e.touches?.[0];
            if (touch) updatePointer(touch.clientX, touch.clientY);
        };
        const handleTouchEnd = () => { pointer.active = false; };

        if (workspaceEl) {
            workspaceEl.addEventListener("pointermove", handlePointerMove, { passive: true });
            workspaceEl.addEventListener("pointerleave", handlePointerLeave, { passive: true });
            workspaceEl.addEventListener("touchmove", handleTouchMove, { passive: true });
            workspaceEl.addEventListener("touchend", handleTouchEnd, { passive: true });
        }

        const resize = () => {
            if (window.innerWidth < 1024) {
                width = 0;
                height = 0;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                return;
            }
            const parent = canvas.parentElement;
            const rect = parent ? parent.getBoundingClientRect() : canvas.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            const nextW = Math.max(300, Math.round(rect.width || window.innerWidth || 960));
            const nextH = Math.max(300, Math.round(rect.height || window.innerHeight || 720));
            width = nextW;
            height = nextH;
            const targetW = Math.round(nextW * dpr);
            const targetH = Math.round(nextH * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resize();
        const rafInit = requestAnimationFrame(resize);
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
        if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

        let prevTime = performance.now();
        let rotY = -0.35;
        let smoothActiveDim = isChatActiveRef.current ? 0.52 : 1.0;
        const startTime = performance.now();

        const drawFrame = (now) => {
            if (window.innerWidth < 1024) {
                rafId = null;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                return;
            }
            if (!width || !height) resize();
            const dt = Math.min((now - prevTime) / 1000, 0.05);
            prevTime = now;
            const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            const targetDim = isChatActiveRef.current ? 0.52 : 1.0;
            smoothActiveDim += (targetDim - smoothActiveDim) * (1 - Math.exp(-dt * 6));

            const targetPtrStrength = pointer.active ? 1 : 0;
            pointer.strength += (targetPtrStrength - pointer.strength) * (1 - Math.exp(-dt * 10));

            const isDesktop = width > 768;
            // Balanced AI Atomic Sphere size framing the hero & top bar crisply
            const baseR = isDesktop
                ? Math.max(152, Math.min(220, Math.min(width, height) * 0.275))
                : Math.max(98, Math.min(134, width * 0.30));

            const cx = width * 0.5 + Math.sin(t * 0.28) * 5;
            const cy = height * (isDesktop ? 0.43 : 0.37) + Math.cos(t * 0.24) * 5;

            // Landing-page smooth fluid harmonic breathing rhythm
            const rhythm = 0.5 + 0.5 * Math.sin(t * 1.85);
            const subWave = 0.5 + 0.5 * Math.cos(t * 3.1 + 0.5);
            const sphereR = baseR * (0.92 + rhythm * 0.11 + subWave * 0.03);

            rotY += dt * 0.42;
            const rotX = 0.25 + Math.sin(t * 0.52) * 0.18;
            const cosY = Math.cos(rotY);
            const sinY = Math.sin(rotY);
            const cosX = Math.cos(rotX);
            const sinX = Math.sin(rotX);
            const fov = sphereR * 3.2;

            const repelRadius = Math.max(88, Math.min(142, baseR * 0.78));
            const repelRadiusSq = repelRadius * repelRadius;
            const repelStrength = 5600;
            const springK = 40;
            const damping = Math.exp(-dt * 8.2);

            if (darkCoreSprite && rainbowSprites.length >= 6) {
                // 0. Subtle rising colorful energy motes dissolving smoothly into the sphere (landing-page feel)
                for (let m = 0; m < WORKSPACE_RAINBOW_MOTES.length; m++) {
                    const mote = WORKSPACE_RAINBOW_MOTES[m];
                    const progress = (t * mote.speed + mote.phase) % 1;
                    const eased = progress * progress * (3 - 2 * progress);
                    const startX = mote.startX * width;
                    const startY = mote.startY * height;
                    const endX = cx + Math.cos(mote.endAngle) * sphereR * mote.endRadius;
                    const endY = cy + Math.sin(mote.endAngle) * sphereR * mote.endRadius;
                    const travel = Math.max(30, startY - endY);
                    const cX1 = startX + mote.startDriftX * width;
                    const cY1 = startY - travel * (0.28 + mote.phase * 0.24);
                    const cX2 = endX + mote.endDriftX * sphereR;
                    const cY2 = endY + travel * mote.endDriftY;
                    const inv = 1 - eased;
                    const px = inv * inv * inv * startX + 3 * inv * inv * eased * cX1 + 3 * inv * eased * eased * cX2 + eased * eased * eased * endX;
                    const py = inv * inv * inv * startY + 3 * inv * inv * eased * cY1 + 3 * inv * eased * eased * cY2 + eased * eased * eased * endY;
                    const alpha = Math.max(0, Math.min(Math.min(1, progress * 3.2), Math.min(1, (1 - progress) * 4.2))) * mote.alpha * smoothActiveDim;
                    const mSz = mote.size * 3.2;
                    ctx.globalAlpha = alpha;
                    ctx.drawImage(rainbowSprites[mote.colorIdx], px - mSz * 0.5, py - mSz * 0.5, mSz, mSz);
                }

                // 1. Crisp 3D Rotating AI Atomic Molecule Sphere (particles carry their own 3D rainbow colors!)
                for (let i = 0; i < count; i++) {
                    const p = WORKSPACE_RAINBOW_PARTICLES[i];
                    const swirlWave = Math.sin(p.lat * 4.5 + p.lon * 2.6 - t * 2.5 + p.phase * 0.3);
                    const flowY = Math.cos(p.lon * 2.0 - t * 1.7 + p.phase) * 0.026;

                    let radialFactor = 1.0;
                    let flowDrift = 0;
                    let flowVisibility = 1.0;
                    if (p.isFlow) {
                        const outCycle = Math.pow(0.5 + 0.5 * Math.sin(t * 1.35 + p.phase + p.lon * 1.3), 1.5);
                        radialFactor = 0.86 + outCycle * 0.48;
                        flowDrift = outCycle * 0.18;
                        flowVisibility = 0.38 + (1 - Math.abs(outCycle - 0.45)) * 0.55;
                    } else {
                        const asymBoost = p.isDense ? 0.048 * rhythm : 0.025 * rhythm;
                        radialFactor = 1 + swirlWave * (0.048 + rhythm * 0.034) + asymBoost;
                    }

                    const cosD = Math.cos(flowDrift);
                    const sinD = Math.sin(flowDrift);
                    const pxRaw = p.x * cosD - p.z * sinD;
                    const pzRaw = p.x * sinD + p.z * cosD;

                    const px = pxRaw * radialFactor;
                    const py = (p.y + flowY) * radialFactor;
                    const pz = pzRaw * radialFactor;

                    const rx1 = px * cosY - pz * sinY;
                    const rz1 = px * sinY + pz * cosY;
                    const ry2 = py * cosX - rz1 * sinX;
                    const rz2 = py * sinX + rz1 * cosX;

                    const persp = fov / Math.max(40, fov - rz2 * sphereR);
                    const baseSx = cx + rx1 * sphereR * persp;
                    const baseSy = cy + ry2 * sphereR * persp;

                    let dxNow = dispX[i];
                    let dyNow = dispY[i];
                    let vxNow = velX[i];
                    let vyNow = velY[i];

                    let ax = -springK * dxNow;
                    let ay = -springK * dyNow;

                    if (pointer.strength > 0.02) {
                        const curX = baseSx + dxNow;
                        const curY = baseSy + dyNow;
                        const offX = curX - pointer.x;
                        const offY = curY - pointer.y;
                        const distSq = offX * offX + offY * offY;
                        if (distSq < repelRadiusSq) {
                            const dist = Math.sqrt(distSq) || 0.5;
                            const falloff = 1 - dist / repelRadius;
                            const pushMag = falloff * falloff * repelStrength * pointer.strength;
                            const nx = offX / dist;
                            const ny = offY / dist;
                            ax += (nx - ny * 0.28) * pushMag;
                            ay += (ny + nx * 0.28) * pushMag;
                        }
                    }

                    vxNow = (vxNow + ax * dt) * damping;
                    vyNow = (vyNow + ay * dt) * damping;
                    dxNow += vxNow * dt;
                    dyNow += vyNow * dt;

                    const dispMag = Math.hypot(dxNow, dyNow);
                    const maxDisp = repelRadius * 1.2;
                    if (dispMag > maxDisp) {
                        const sc = maxDisp / dispMag;
                        dxNow *= sc;
                        dyNow *= sc;
                    }

                    dispX[i] = dxNow;
                    dispY[i] = dyNow;
                    velX[i] = vxNow;
                    velY[i] = vyNow;

                    const sx = baseSx + dxNow;
                    const sy = baseSy + dyNow;

                    const depthNorm = Math.max(0, Math.min(1, (rz2 + 1.0) * 0.5));
                    const rimWeight = Math.min(1, Math.hypot(rx1, ry2) * 0.96);
                    const centerEase = 0.40 + rimWeight * 0.60;
                    let alpha = (0.32 + depthNorm * 0.50 + (p.isDense ? 0.16 : 0.04)) * centerEase * smoothActiveDim;
                    if (p.isFlow) alpha *= flowVisibility;
                    alpha = Math.max(0.20, Math.min(0.94, alpha));

                    // Each molecule keeps its own 3D rainbow color so rotation & swirling movement are vividly visible!
                    const sprite = p.colorMix > 0.68 ? darkCoreSprite : rainbowSprites[p.colorIdx];
                    const drawSz = Math.max(4.4, p.size * persp * (1.12 + depthNorm * 0.62) * (isDesktop ? 1.8 : 1.58));
                    ctx.globalAlpha = alpha;
                    ctx.drawImage(sprite, sx - drawSz * 0.5, sy - drawSz * 0.5, drawSz, drawSz);
                }

                // 2. 6 Structured Tilted 3D Atomic Orbital Electron Streams rotating WITH the sphere + cursor avoidance
                const atomicOrbits = [
                    { rScale: 1.12, tiltX: 0.78, tiltZ: 0.32, speed: 1.55, phase: 0.0, colorIdx: 0 },
                    { rScale: 1.17, tiltX: -0.62, tiltZ: 0.88, speed: -1.32, phase: 1.4, colorIdx: 4 },
                    { rScale: 1.22, tiltX: 0.38, tiltZ: -0.95, speed: 1.18, phase: 2.7, colorIdx: 2 },
                    { rScale: 1.27, tiltX: -0.92, tiltZ: -0.45, speed: -1.05, phase: 4.1, colorIdx: 5 },
                    { rScale: 1.19, tiltX: 1.12, tiltZ: 0.65, speed: 1.42, phase: 5.2, colorIdx: 1 },
                    { rScale: 1.31, tiltX: -0.28, tiltZ: 1.18, speed: -0.94, phase: 3.3, colorIdx: 3 },
                ];

                const trailSteps = 15;
                for (let oIdx = 0; oIdx < atomicOrbits.length; oIdx++) {
                    const orb = atomicOrbits[oIdx];
                    const orbR = sphereR * orb.rScale;
                    const cTX = Math.cos(orb.tiltX + Math.sin(t * 0.45 + oIdx) * 0.08);
                    const sTX = Math.sin(orb.tiltX + Math.sin(t * 0.45 + oIdx) * 0.08);
                    const cTZ = Math.cos(orb.tiltZ);
                    const sTZ = Math.sin(orb.tiltZ);
                    const headAng = orb.phase + t * orb.speed;
                    const dirSign = orb.speed >= 0 ? -1 : 1;
                    const orbSprite = rainbowSprites[orb.colorIdx];

                    for (let stepIdx = trailSteps; stepIdx >= 0; stepIdx--) {
                        const trailNorm = stepIdx / trailSteps;
                        const ang = headAng + dirSign * trailNorm * 0.78;
                        const waveOffset = 1 + Math.sin(ang * 3 + t * 2.4) * 0.035;

                        const x0 = Math.cos(ang) * waveOffset;
                        const z0 = Math.sin(ang) * waveOffset;
                        const y1 = -z0 * sTX;
                        const z1 = z0 * cTX;
                        const x2 = x0 * cTZ - y1 * sTZ;
                        const y2 = x0 * sTZ + y1 * cTZ;

                        // Couple electron orbit into the rotating 3D sphere frame
                        const rx1 = x2 * cosY - z1 * sinY;
                        const rz1 = x2 * sinY + z1 * cosY;
                        const perspOrb = fov / Math.max(40, fov - rz1 * orbR);
                        let ex = cx + rx1 * orbR * perspOrb;
                        let ey = cy + y2 * orbR * perspOrb;

                        if (pointer.strength > 0.02) {
                            const dxE = ex - pointer.x;
                            const dyE = ey - pointer.y;
                            const distE = Math.hypot(dxE, dyE);
                            if (distE > 0.5 && distE < repelRadius) {
                                const pushE = Math.pow(1 - distE / repelRadius, 2) * 34 * pointer.strength;
                                ex += (dxE / distE) * pushE;
                                ey += (dyE / distE) * pushE;
                            }
                        }

                        const depthAlpha = 0.35 + ((rz1 + 1) * 0.5) * 0.65;
                        const isHead = stepIdx === 0;
                        const dotSz = isHead ? 10.5 * perspOrb : Math.max(2.6, (1 - trailNorm * 0.7) * 5.8 * perspOrb);
                        const headAlpha = (1 - trailNorm) * (1 - trailNorm * 0.5) * depthAlpha * smoothActiveDim;

                        ctx.globalAlpha = Math.max(0.08, Math.min(0.95, isHead ? 0.94 * smoothActiveDim : headAlpha));
                        ctx.drawImage(orbSprite, ex - dotSz * 0.5, ey - dotSz * 0.5, dotSz, dotSz);
                    }
                }
                ctx.globalAlpha = 1;
            }

            if (!prefersReducedMotion && window.innerWidth >= 1024) {
                rafId = requestAnimationFrame(drawFrame);
            } else {
                rafId = null;
            }
        };

        const handleViewportResize = () => {
            resize();
            if (window.innerWidth >= 1024 && !rafId && !prefersReducedMotion) {
                prevTime = performance.now();
                rafId = requestAnimationFrame(drawFrame);
            }
        };

        window.addEventListener("resize", handleViewportResize, { passive: true });
        if (window.innerWidth >= 1024) {
            rafId = requestAnimationFrame(drawFrame);
        }

        return () => {
            cancelAnimationFrame(rafInit);
            if (rafId) cancelAnimationFrame(rafId);
            window.removeEventListener("resize", handleViewportResize);
            if (ro) ro.disconnect();
            if (workspaceEl) {
                workspaceEl.removeEventListener("pointermove", handlePointerMove);
                workspaceEl.removeEventListener("pointerleave", handlePointerLeave);
                workspaceEl.removeEventListener("touchmove", handleTouchMove);
                workspaceEl.removeEventListener("touchend", handleTouchEnd);
            }
        };
    }, []);

    return <canvas ref={canvasRef} className="workspace-rainbow-molecule-canvas" />;
});
async function compressImageThumbnail(dataUrl, maxDim = 480, quality = 0.72) {
    if (typeof window === "undefined" || !dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
        return undefined;
    }
    return new Promise((resolve) => {
        const img = new window.Image();
        img.onload = () => {
            try {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    const ratio = Math.min(maxDim / width, maxDim / height);
                    width = Math.max(1, Math.round(width * ratio));
                    height = Math.max(1, Math.round(height * ratio));
                }
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    resolve(undefined);
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", quality));
            } catch {
                resolve(undefined);
            }
        };
        img.onerror = () => resolve(undefined);
        img.src = dataUrl;
    });
}

async function compressGeneratedImageForHistory(dataUrl) {
    if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
        return undefined;
    }
    if (dataUrl.length <= 88000) return dataUrl;
    const attempts = [
        [640, 0.74],
        [512, 0.66],
        [440, 0.56],
        [360, 0.48],
    ];
    let latest = undefined;
    for (const [dim, qual] of attempts) {
        const candidate = await compressImageThumbnail(dataUrl, dim, qual);
        if (candidate) {
            latest = candidate;
            if (candidate.length <= 88000) return candidate;
        }
    }
    return latest;
}

function formatReadableFileSize(bytes) {
    if (!bytes || bytes <= 0) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageGenerationPrompt(raw = "") {
    const q = (raw || "").toLowerCase();
    return /\b(?:generate|create|make|draw|paint|design|render|imagine)\b.{0,28}\b(?:image|photo|picture|pic|artwork|illustration|portrait|poster|wallpaper|logo|sketch)\b/i.test(q)
        || /\b(?:image|photo|picture|tasveer|tasbir|chobi)\s+(?:banao|banaye|banana|create|generate|koro|dao)\b/i.test(q)
        || /(?:तस्वीर|फोटो|चित्र)\s*(?:बनाओ|बनाएं|तैयार)|(?:ছবি|ফটো)\s*(?:বানাও|তৈরি কর|আঁকো)/i.test(raw || "");
}

const IMAGE_STYLES = [
    { id: "photorealistic", label: "Realistic" },
    { id: "cinematic", label: "Cinematic" },
    { id: "illustration", label: "Illustration" },
    { id: "artistic", label: "Fine Art" },
    { id: "minimal", label: "Minimal" },
];

const IMAGE_RATIOS = [
    { id: "square", label: "1:1" },
    { id: "landscape", label: "16:9" },
    { id: "portrait", label: "3:4" },
];

const modes = [
    { id: "ai", label: "AI Super Search", desc: "Synthesized multi-source answer", icon: Sparkles },
    { id: "web", label: "Web Evidence", desc: "Real-time live internet sources", icon: Globe2 },
    { id: "news", label: "Live News", desc: "Latest regional and national reports", icon: Newspaper },
    { id: "deep", label: "Deep Research", desc: "Comprehensive fact analysis", icon: Compass },
];
export const SearchWorkspace = React.memo(function SearchWorkspace({
    initialQuery = "",
    initialLanguage = "auto",
    initialSessionId = null,
    onReturnHome,
    onLaunchLiveAssistant,
    onMicStateChange,
    wakeSupported = false,
    isWakeListening = false,
    wakeNeedsTapToArm = false,
    wakePermissionDenied = false,
    wakeHearingAudio = false,
    onToggleWake,
} = {}) {
    const [query, setQuery] = useState(initialQuery);
    const [language, setLanguage] = useState(initialLanguage);
    const [mode, setMode] = useState("ai");
    const [result, setResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [sourceOpen, setSourceOpen] = useState(true);
    const [whyOpen, setWhyOpen] = useState(false);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const [audioSpeed, setAudioSpeed] = useState(1.0);
    const [showDiagnostics, setShowDiagnostics] = useState(false);
    const [searchHistoryThreads, setSearchHistoryThreads] = useState([]);
    const [activeChatId, setActiveChatId] = useState(null);
    const [activeMessages, setActiveMessages] = useState([]);
    const [activeSessionMeta, setActiveSessionMeta] = useState(null);
    const [unarchivedLegacyItem, setUnarchivedLegacyItem] = useState(null);
    // High-Tech Voice Clone & Acoustic Match State
    const [voiceCloneActive, setVoiceCloneActive] = useState(false);
    const [matchedVoiceProfile, setMatchedVoiceProfile] = useState(null);
    const [isCloningVoice, setIsCloningVoice] = useState(false);
    // Multimodal File & Photo Attachment State
    const [attachedFile, setAttachedFile] = useState(null);
    // AI Studio Image Generator Controls
    const [imageStyle, setImageStyle] = useState("photorealistic");
    const [imageAspectRatio, setImageAspectRatio] = useState("square");
    const [exportToast, setExportToast] = useState("");
    const searchInputRef = useRef(null);
    const contentRef = useRef(null);
    const fileInputRef = useRef(null);
    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        if (file.size > 15 * 1024 * 1024) {
            setError("File size exceeds 15MB limit. Please choose a smaller photo or document.");
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = reader.result;
            setAttachedFile({
                name: file.name,
                type: file.type || "application/octet-stream",
                size: file.size,
                data: dataUrl,
                previewUrl: file.type.startsWith("image/") ? dataUrl : undefined,
            });
            setError("");
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 50);
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };
    const handleRemoveAttachedFile = () => {
        setAttachedFile(null);
    };
    const handlePaste = (e) => {
        const items = e.clipboardData?.items;
        if (!items)
            return;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.startsWith("image/")) {
                const file = items[i].getAsFile();
                if (file) {
                    const reader = new FileReader();
                    reader.onload = () => {
                        const dataUrl = reader.result;
                        setAttachedFile({
                            name: file.name || "Pasted image.png",
                            type: file.type,
                            size: file.size,
                            data: dataUrl,
                            previewUrl: dataUrl,
                        });
                        setError("");
                    };
                    reader.readAsDataURL(file);
                    break;
                }
            }
        }
    };
    const { user, userMemory, saveBrainMemoryNotes, addToHistory, history, isAuthenticated, openAuthModal, deleteHistoryItem, togglePinHistoryItem } = useAuth();
    const [convMenuAnchor, setConvMenuAnchor] = useState(null);
    const [pendingDeleteActiveChat, setPendingDeleteActiveChat] = useState(null);
    const [translateModalTarget, setTranslateModalTarget] = useState(null);
    const [messageTranslations, setMessageTranslations] = useState({});
    const translationCacheRef = useRef(new Map());

    const handleToggleTranslateMenu = (msgKey, sourceText) => {
        setTranslateModalTarget((prev) =>
            prev?.messageKey === msgKey ? null : { messageKey: msgKey, text: sourceText || "" }
        );
    };

    const handleDismissTranslation = (msgKey) => {
        setTranslateModalTarget((prev) => (prev?.messageKey === msgKey ? null : prev));
        setMessageTranslations((prev) => {
            if (!prev[msgKey]) return prev;
            const next = { ...prev };
            delete next[msgKey];
            return next;
        });
    };

    const handleTranslateMessage = async (msgKey, sourceText, targetCode) => {
        const cleanText = String(sourceText || "").trim();
        if (!cleanText || !targetCode) return;
        setTranslateModalTarget(null);

        const cacheKey = `${msgKey}::${targetCode}`;
        const cached = translationCacheRef.current.get(cacheKey);
        if (cached) {
            setMessageTranslations((prev) => ({
                ...prev,
                [msgKey]: { loading: false, text: cached, targetLang: targetCode, error: "" },
            }));
            return;
        }

        setMessageTranslations((prev) => ({
            ...prev,
            [msgKey]: { loading: true, text: "", targetLang: targetCode, error: "" },
        }));

        try {
            const res = await fetch("/api/translate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: cleanText, targetLanguage: targetCode }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.translatedText) {
                throw new Error(data?.message || "Translation failed");
            }
            translationCacheRef.current.set(cacheKey, data.translatedText);
            setMessageTranslations((prev) => ({
                ...prev,
                [msgKey]: { loading: false, text: data.translatedText, targetLang: targetCode, error: "" },
            }));
        } catch (err) {
            setMessageTranslations((prev) => ({
                ...prev,
                [msgKey]: { loading: false, text: "", targetLang: targetCode, error: err?.message || "Could not translate right now." },
            }));
        }
    };

    const activeHistoryItem = useMemo(() => {
        if (activeChatId) {
            const byId = history.find((item) => item.id === activeChatId);
            if (byId) return byId;
        }
        const lookup = (result?.query || activeSessionMeta?.query || unarchivedLegacyItem?.query || query || "").trim().toLowerCase();
        if (!lookup) return null;
        return history.find((item) => item.query.trim().toLowerCase() === lookup) || null;
    }, [activeChatId, activeSessionMeta?.query, history, query, result?.query, unarchivedLegacyItem?.query]);
    const timeGreeting = useMemo(() => {
        const hr = new Date().getHours();
        if (hr < 12) return "Good morning";
        if (hr < 17) return "Good afternoon";
        return "Good evening";
    }, []);
    const firstName = user?.name ? user.name.trim().split(" ")[0] : null;
    const { isSpeaking, speak, stopAudio, setSpeed } = useAudioPlayer();
    const selectedLanguage = useMemo(() => languageByCode(language), [language]);
    // Without Google authentication, immediately return home and open auth modal
    useEffect(() => {
        if (!isAuthenticated) {
            if (onReturnHome) {
                onReturnHome();
            }
            openAuthModal();
        }
    }, [isAuthenticated, onReturnHome, openAuthModal]);
    // Auto-detect Indic scripts when user types
    const handleQueryChange = (val) => {
        setQuery(val);
    };
    useEffect(() => {
        if (initialQuery && initialQuery.trim()) {
            setQuery(initialQuery.trim());
            if (initialLanguage && initialLanguage !== "auto") {
                setLanguage(initialLanguage);
            }
            void submitSearch(initialQuery.trim(), "ai", false, initialLanguage || "auto");
        }
    }, [initialQuery, initialLanguage]);

    // When returning automatically from a Live Voice call, open that live conversation right inside the chat window
    const openedInitialSessionRef = useRef(null);
    useEffect(() => {
        if (!initialSessionId || openedInitialSessionRef.current === initialSessionId) return;
        const found = history.find((item) => item.id === initialSessionId);
        if (!found) return;
        openedInitialSessionRef.current = initialSessionId;
        const itemMessages = Array.isArray(found.messages) ? found.messages : [];
        stopAudio();
        setError("");
        setIsLoading(false);
        setQuery("");
        setLanguage(found.language || "auto");
        setActiveChatId(found.id);
        setResult(null);
        setUnarchivedLegacyItem(null);
        setActiveMessages(itemMessages);
        setActiveSessionMeta({
            id: found.id,
            title: found.title || found.query,
            query: found.query,
            type: "live",
            language: found.language || "auto",
            timestamp: found.timestamp,
        });
    }, [initialSessionId, history, stopAudio]);
    async function submitSearch(nextQuery = query, nextMode = mode, shouldAutoSpeak = false, nextLang = language, fileToAnalyze = attachedFile, overrideChatId = null) {
        const trimmed = nextQuery.trim();
        if (!trimmed && !fileToAnalyze)
            return;
        stopAudio();
        setQuery(trimmed);
        setError("");
        setUnarchivedLegacyItem(null);
        setIsLoading(true);
        try {
            const shouldGenerateImage = nextMode === "generate_image" || (!fileToAnalyze && nextMode === "ai" && isImageGenerationPrompt(trimmed));
            const effectiveMode = shouldGenerateImage ? "generate_image" : nextMode;

            const isFirstTurnOfChat = !overrideChatId && activeMessages.length === 0 && !result;
            const localMemUpdates = trimmed ? extractPersonalMemoryUpdates(trimmed) : [];
            if (localMemUpdates.length > 0) {
                saveBrainMemoryNotes?.(localMemUpdates);
            }
            const clientTimeStr = typeof window !== "undefined"
                ? new Date().toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })
                : "";
            const userContextPayload = (userMemory?.userFirstName || (userMemory?.brainNotes && userMemory.brainNotes.length > 0) || localMemUpdates.length > 0)
                ? {
                    userName: userMemory?.userName || "",
                    userFirstName: userMemory?.userFirstName || "",
                    userEmail: userMemory?.userEmail || "",
                    isFirstTurn: isFirstTurnOfChat,
                    brainNotes: [...(userMemory?.brainNotes || []), ...localMemUpdates],
                    birthdayContext: userMemory?.birthdayContext || null,
                    clientTime: clientTimeStr,
                }
                : undefined;

            const data = shouldGenerateImage
                ? await IndicaApiClient.generateImage({
                    prompt: trimmed,
                    language: nextLang,
                    style: imageStyle,
                    aspectRatio: imageAspectRatio,
                })
                : await IndicaApiClient.search({
                    query: trimmed || (fileToAnalyze ? "Please analyze and describe this uploaded image or document in thorough detail." : ""),
                    mode: nextMode,
                    language: nextLang,
                    userContext: userContextPayload,
                    file: fileToAnalyze ? {
                        name: fileToAnalyze.name,
                        type: fileToAnalyze.type,
                        data: fileToAnalyze.data,
                    } : undefined,
                });

            if (Array.isArray(data?.memoryUpdates) && data.memoryUpdates.length > 0) {
                saveBrainMemoryNotes?.(data.memoryUpdates);
            }

            // Prepare compact attachment snapshot (compressed photo thumbnail or PDF/doc metadata) for safe history
            let attachmentSnapshot = null;
            if (fileToAnalyze) {
                const isImg = String(fileToAnalyze.type || "").startsWith("image/");
                const compressedThumb = isImg ? await compressImageThumbnail(fileToAnalyze.data) : undefined;
                attachmentSnapshot = {
                    name: fileToAnalyze.name,
                    type: fileToAnalyze.type || "application/octet-stream",
                    size: fileToAnalyze.size || 0,
                    ...(compressedThumb ? { previewUrl: compressedThumb, data: compressedThumb } : {}),
                };
            }

            let archivedResult = attachmentSnapshot
                ? { ...data, attachedFile: { ...(data.attachedFile || {}), ...attachmentSnapshot } }
                : data;

            if (data?.generatedImage?.dataUrl) {
                const compactGenThumb = await compressGeneratedImageForHistory(data.generatedImage.dataUrl);
                archivedResult = {
                    ...archivedResult,
                    generatedImage: {
                        ...data.generatedImage,
                        dataUrl: compactGenThumb || data.generatedImage.dataUrl,
                    },
                };
            }

            const historyTitle = trimmed || `${fileToAnalyze?.name || "Uploaded document"}`;
            const targetChatId = overrideChatId || activeChatId;
            const savedChatId = addToHistory(historyTitle, data.language, effectiveMode, archivedResult, targetChatId, attachmentSnapshot);
            if (savedChatId) setActiveChatId(savedChatId);

            // Clear pending file from search input bar after sending
            if (fileToAnalyze && fileToAnalyze === attachedFile) {
                setAttachedFile(null);
            }

            // If user is continuing a multi-turn thread (e.g. Live Voice or multi-turn chat), append cleanly to thread
            if (targetChatId && activeMessages.length > 0 && !overrideChatId) {
                const now = Date.now();
                const appended = [
                    ...activeMessages,
                    {
                        role: "user",
                        content: historyTitle,
                        timestamp: now,
                        language: data.language,
                        ...(attachmentSnapshot ? { attachment: attachmentSnapshot } : {}),
                    },
                    {
                        role: "assistant",
                        content: data.answer || data.executiveSummary || "",
                        timestamp: now + 1,
                        language: data.language,
                        sources: Array.isArray(data.sources) ? data.sources : [],
                        result: archivedResult,
                    },
                ];
                setActiveMessages(appended);
                setResult(null);
                setQuery("");
            } else {
                setResult(data);
                setActiveMessages([]);
                setActiveSessionMeta({ id: savedChatId, title: historyTitle, query: historyTitle, type: "chat", language: data.language });
            }

            setMobileNavOpen(false);
            setSearchHistoryThreads((prev) => [{ query: historyTitle, answer: data }, ...prev.slice(0, 8)]);
            if (shouldAutoSpeak) {
                const textToSpeak = data.spokenExplanation || data.executiveSummary || data.answer;
                const targetVoiceId = voiceCloneActive && matchedVoiceProfile ? matchedVoiceProfile.id : undefined;
                void speak(textToSpeak, data.language, targetVoiceId, audioSpeed);
            }
        }
        catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "We encountered an issue connecting to search providers. Please try again.");
        }
        finally {
            setIsLoading(false);
        }
    }
    const { isListening, isTranscribing, startListening, stopListening } = useSpeechRecognition({
        language,
        onSpeechResult: (transcript) => {
            setQuery(transcript);
        },
        onSpeechEnd: (finalTranscript, detectedLang, audioBlob) => {
            const textToSearch = finalTranscript.trim() || query.trim();
            if (textToSearch) {
                const resolvedLang = detectedLang && detectedLang !== "auto" ? detectedLang : detectLanguage(textToSearch, language);
                if (resolvedLang && resolvedLang !== "auto") {
                    setLanguage(resolvedLang);
                }
                // Real-Time Acoustic Voice Analysis & Dynamic Voice Cloning
                if (voiceCloneActive && audioBlob) {
                    setIsCloningVoice(true);
                    void analyzeAcousticDNA(audioBlob).then(({ suggestedProfile }) => {
                        setMatchedVoiceProfile(suggestedProfile);
                    });
                    void IndicaApiClient.cloneVoice(audioBlob).then((cloneRes) => {
                        if (cloneRes?.voiceId) {
                            setMatchedVoiceProfile((prev) => prev ? { ...prev, id: cloneRes.voiceId, isCustomClone: cloneRes.isCloned } : null);
                        }
                    }).finally(() => {
                        setIsCloningVoice(false);
                    });
                }
                void submitSearch(textToSearch, mode, true, resolvedLang);
            }
        },
        onError: (errMsg) => {
            setError(errMsg);
        },
    });
    useEffect(() => {
        onMicStateChange?.(Boolean(isListening || isTranscribing));
        return () => onMicStateChange?.(false);
    }, [isListening, isTranscribing, onMicStateChange]);
    function handleModeChange(nextMode) {
        setMode(nextMode);
        setMobileNavOpen(false);
        if (query.trim()) {
            void submitSearch(query, nextMode);
        }
    }
    function handleCopy(text) {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
            void navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    }
    async function handleExportDoc(format, docPayload) {
        if (!docPayload?.content) return;
        try {
            setExportToast(`Preparing ${format.toUpperCase()}...`);
            if (format === "pdf") {
                exportToPdf(docPayload);
                setExportToast("PDF downloaded!");
            } else {
                await exportToDocx(docPayload);
                setExportToast("Word (.docx) downloaded!");
            }
        } catch (err) {
            console.error("Export error:", err);
            setError("Unable to export document right now. Please try again.");
            setExportToast("");
        } finally {
            setTimeout(() => setExportToast(""), 2600);
        }
    }
    function newConversation() {
        stopAudio();
        stopListening();
        setQuery("");
        setAttachedFile(null);
        setResult(null);
        setActiveChatId(null);
        setActiveMessages([]);
        setActiveSessionMeta(null);
        setUnarchivedLegacyItem(null);
        setTranslateModalTarget(null);
        setMessageTranslations({});
        setError("");
        setCopied(false);
        setMobileNavOpen(false);
        contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
            searchInputRef.current?.focus();
        }, 60);
    }
    function handleGoHome() {
        newConversation();
        if (onReturnHome) {
            onReturnHome();
        }
    }
    const handleSelectHistory = (hQuery, hLang, hMode, hItem) => {
        stopAudio();
        setError("");
        setIsLoading(false);
        setMobileNavOpen(false);
        // Never auto-re-search old chats on click — keep search input clear for follow-ups
        setQuery("");
        setTranslateModalTarget(null);
        setMessageTranslations({});
        setLanguage(hLang || "auto");
        if (hMode && hMode !== "live") setMode(hMode);
        setActiveChatId(hItem?.id || null);

        const itemMessages = Array.isArray(hItem?.messages) ? hItem.messages : [];
        const isLiveSession = hItem?.type === "live" || String(hItem?.id || "").startsWith("live_");
        const lastAssistantWithResult = [...itemMessages].reverse().find((m) => m?.role === "assistant" && m?.result)?.result;
        const resolvedItemResult = hItem?.result
            ? {
                ...(lastAssistantWithResult || {}),
                ...hItem.result,
                ...(lastAssistantWithResult?.generatedImage?.dataUrl && !hItem.result?.generatedImage?.dataUrl
                    ? { generatedImage: { ...(hItem.result.generatedImage || {}), ...lastAssistantWithResult.generatedImage } }
                    : {}),
            }
            : lastAssistantWithResult;

        // 1. Live Voice session OR multi-turn conversation -> open full chronological thread view (0 API calls!)
        if ((isLiveSession || itemMessages.length > 2 || (!resolvedItemResult && itemMessages.length > 0)) && itemMessages.length > 0) {
            setResult(null);
            setUnarchivedLegacyItem(null);
            setActiveMessages(itemMessages);
            setActiveSessionMeta({
                id: hItem.id,
                title: hItem.title || hItem.query,
                query: hItem.query,
                type: isLiveSession ? "live" : "chat",
                mode: hItem.mode || hMode || "ai",
                language: hItem.language || hLang || "auto",
                timestamp: hItem.timestamp,
            });
            contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        // 2. Single-turn archived search result -> display rich saved ResultPanel instantly (0 API calls!)
        if (resolvedItemResult && (resolvedItemResult.answer || resolvedItemResult.executiveSummary || resolvedItemResult.generatedImage?.dataUrl || resolvedItemResult.documentTemplate)) {
            setActiveMessages([]);
            setUnarchivedLegacyItem(null);
            setActiveSessionMeta({
                id: hItem.id,
                title: hItem.title || hItem.query,
                query: hItem.query,
                type: "chat",
                mode: hItem.mode || hMode || "ai",
                language: resolvedItemResult.language || hLang || "auto",
            });
            setResult(resolvedItemResult);
            contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        // 3. Legacy item created before full archiving: display saved inquiry archive without auto-sending
        setResult(null);
        setActiveMessages([]);
        setActiveSessionMeta(null);
        setUnarchivedLegacyItem(hItem || { id: null, query: hQuery, language: hLang || "auto", mode: hMode || "ai" });
        contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    };
    const [sidebarOpen, setSidebarOpen] = useState(true);
    useEffect(() => {
        if (typeof window !== "undefined" && window.innerWidth <= 768) {
            setSidebarOpen(false);
        }
    }, []);
    const hasConversationView = Boolean(result || activeMessages.length > 0 || unarchivedLegacyItem);

    return (<main className={`shell ${!sidebarOpen ? "shell-sidebar-closed" : ""}`}>
      {/* ChatGPT-Grade Sidebar */}
      <ChatGptSidebar currentQuery={result?.query || activeSessionMeta?.query || unarchivedLegacyItem?.query || query} activeChatId={activeChatId} onNewChat={newConversation} onSelectChat={handleSelectHistory} isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} onReturnHome={handleGoHome}/>

      {sidebarOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}/>}

      {/* Main Container */}
      <section className="workspace">
        {/* Compact Google/NeuralKinetics Rainbow Halo Aura + 120 FPS Colorful Molecule Sphere */}
        <div className={`workspace-chromatic-stage ${hasConversationView ? "is-chat-active" : ""}`} aria-hidden="true">
          <div className="workspace-chromatic-orbit">
            <div className="workspace-chromatic-ring" />
            <div className="workspace-chromatic-ring-inner" />
            <div className="workspace-chromatic-core" />
          </div>
          <WorkspaceRainbowMoleculeCanvas isChatActive={hasConversationView} />
        </div>

        {/* Top Header */}
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && (<div className="topbar-collapsed-brand">
                <button className="gpt-icon-btn topbar-expand-btn" onClick={() => setSidebarOpen(true)} title="Open sidebar" aria-label="Open sidebar">
                  <PanelLeftClose size={18} strokeWidth={1.75} style={{ transform: "rotate(180deg)" }}/>
                </button>
                <BrandMark onReturnHome={handleGoHome}/>
              </div>)}
            <div className="engine-status-badge modern-status-badge">
              <span className="live-status-ping"/>
              <span>Live Indic Grounding</span>
            </div>
          </div>

          <div className="topbar-actions">
            {wakeSupported && onToggleWake && (
              <button
                type="button"
                onClick={onToggleWake}
                className={`topbar-wake-arm-btn ${isWakeListening ? "armed" : ""} ${wakePermissionDenied ? "denied" : ""} ${wakeHearingAudio ? "hearing" : ""}`}
                title={
                  wakePermissionDenied
                    ? "Microphone blocked in browser settings — allow mic & click here"
                    : isWakeListening
                    ? "Hands-free 'Hay Indica' wake-up is ON (Click to pause)"
                    : "Tap to enable hands-free 'Hay Indica' voice wake-up"
                }
                aria-label="Toggle Hay Indica hands-free wake word"
                aria-pressed={isWakeListening}
              >
                <span className="topbar-wake-left">
                  <Radio size={14} strokeWidth={2} className={`topbar-wake-icon ${isWakeListening ? "wake-radio-pulse" : ""}`} />
                  <span className="topbar-wake-brand-desktop">Hay Indica</span>
                  <span className="topbar-wake-brand-mobile">Indica</span>
                </span>
                <span className="topbar-wake-status-chip">
                  {isWakeListening && !wakePermissionDenied && (
                    <span className="topbar-wake-chip-dot" aria-hidden="true" />
                  )}
                  <span>
                    {wakePermissionDenied
                      ? "Mic !"
                      : isWakeListening
                      ? wakeHearingAudio
                        ? "Live"
                        : "ON"
                      : wakeNeedsTapToArm
                      ? "Enable"
                      : "OFF"}
                  </span>
                </span>
              </button>
            )}
            <button type="button" onClick={handleGoHome} className="help-button" title="Home - Return to Landing Page" aria-label="Home">
              <Home size={14} strokeWidth={1.75} className="black-outline-icon"/> Home
            </button>
            {(result || activeMessages.length > 0 || unarchivedLegacyItem || activeHistoryItem) && (
              <button
                type="button"
                className="topbar-conv-menu-btn"
                onClick={(e) => setConvMenuAnchor(e.currentTarget.getBoundingClientRect())}
                title="Conversation options (Pin, Copy, Delete)"
                aria-label="Conversation options"
              >
                <MoreHorizontal size={16} strokeWidth={2} />
              </button>
            )}
            <UserProfileMenu variant="topbar" onSelectHistory={handleSelectHistory}/>
          </div>
        </header>

        {/* Content Body */}
        {(() => {
          const isLiveSessionView = activeSessionMeta?.type === "live";
          return (
            <div ref={contentRef} className={`content ${hasConversationView ? "has-results" : ""}`}>
              <section className="search-stage">
                <div className={`headline-block ${!hasConversationView ? "hero-centered" : ""}`}>
                  {!hasConversationView ? (
                    <div className="pro-workspace-hero">
                      <div className={`pro-greeting-pill ${userMemory?.birthdayContext?.isBirthdayToday ? "is-birthday" : ""}`}>
                        <span className="pro-greeting-dot" />
                        <span>
                          {userMemory?.birthdayContext?.isBirthdayToday
                            ? `Happy Birthday, ${firstName || "Friend"}${userMemory.birthdayContext.ageTurning ? ` — ${userMemory.birthdayContext.ageTurning}` : ""}`
                            : firstName
                            ? `${timeGreeting}, ${firstName}`
                            : "Neural Indic Intelligence"}
                        </span>
                      </div>
                      <h1 className="pro-workspace-title">
                        Every Voice Has a Question. <br />
                        <span className="pro-italic-serif">INDICA Has the Answer.</span>
                      </h1>
                      <p className="pro-workspace-subtitle">
                        {userMemory?.birthdayContext?.isBirthdayToday
                          ? `Wishing you a joyful birthday, ${firstName || "my friend"}! Ask me anything or let's plan a memorable day around your schedule.`
                          : "Ask naturally in any Indian language. Indica retrieves live multi-engine evidence, analyzes documents, and converses with authentic human warmth."}
                      </p>
                      {userMemory?.birthdayContext?.isBirthdayToday && (
                        <button
                          type="button"
                          className="pro-birthday-action-pill"
                          onClick={() => void submitSearch(`It is my birthday today! Give me warm wishes and suggest how I can celebrate well around my work schedule and hobbies.`, "ai", true)}
                        >
                          <Sparkles size={13} />
                          <span>Hear your personal Birthday Wish &amp; Day Plan</span>
                        </button>
                      )}
                    </div>
                  ) : result ? (
                    <div className="result-header-block">
                      <div className="result-meta-row">
                        <span className="result-kicker">Verified Inquiry</span>
                        <span className="result-lang-tag">
                          <Languages size={12} strokeWidth={1.75}/> {languageByCode(result.language).nativeLabel} ({languageByCode(result.language).label})
                        </span>
                        <span className="result-mode-tag">{mode.toUpperCase()} MODE</span>
                      </div>
                      <h1 className="result-title">{result.query}</h1>
                    </div>
                  ) : activeMessages.length > 0 ? (
                    <div className="result-header-block">
                      <div className="result-meta-row">
                        <span className="result-kicker">
                          {isLiveSessionView ? "Indica Live Session" : "Saved Conversation"}
                        </span>
                        <span className="result-lang-tag">
                          <Languages size={12} strokeWidth={1.75}/> {languageByCode(activeSessionMeta?.language || language).nativeLabel}
                        </span>
                        <span className="result-mode-tag">
                          {Math.max(1, Math.ceil(activeMessages.length / 2))} {activeMessages.length <= 2 ? "TURN" : "TURNS"}
                        </span>
                      </div>
                      <h1 className="result-title">{activeSessionMeta?.title || activeSessionMeta?.query || "Conversation"}</h1>
                    </div>
                  ) : (
                    <div className="result-header-block">
                      <div className="result-meta-row">
                        <span className="result-kicker">Saved Inquiry Archive</span>
                        <span className="result-lang-tag">
                          <Languages size={12} strokeWidth={1.75}/> {languageByCode(unarchivedLegacyItem?.language || "auto").nativeLabel}
                        </span>
                      </div>
                      <h1 className="result-title">{unarchivedLegacyItem?.title || unarchivedLegacyItem?.query}</h1>
                    </div>
                  )}
                </div>

                {/* Quick Search Mode Switcher Pills */}
                <svg className="t-gooey-svg" xmlns="http://www.w3.org/2000/svg" version="1.1" aria-hidden="true">
                  <defs>
                    <filter id="t-gooey-effect">
                      <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
                      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9" result="goo" />
                      <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                    </filter>
                  </defs>
                </svg>
                <div className="search-mode-switcher-bar">
                  <LiquidModePill className={mode === "ai" ? "active" : ""} onClick={() => handleModeChange("ai")}>
                    <Sparkles size={14} strokeWidth={1.75}/>
                    <span>AI Synthesis</span>
                  </LiquidModePill>
                  <LiquidModePill className={mode === "generate_image" ? "active" : ""} onClick={() => handleModeChange("generate_image")}>
                    <Wand2 size={14} strokeWidth={1.75}/>
                    <span>Generate Photo</span>
                  </LiquidModePill>
                  <LiquidModePill className={mode === "document" ? "active" : ""} onClick={() => handleModeChange("document")}>
                    <FileDown size={14} strokeWidth={1.75}/>
                    <span className="search-mode-label-desktop">Create PDF / Doc</span>
                    <span className="search-mode-label-mobile">PDF / Doc</span>
                  </LiquidModePill>
                  <LiquidModePill className={mode === "deep" ? "active" : ""} onClick={() => handleModeChange("deep")}>
                    <Globe2 size={14} strokeWidth={1.75}/>
                    <span>Deep Web</span>
                  </LiquidModePill>
                  <LiquidModePill className={mode === "news" ? "active" : ""} onClick={() => handleModeChange("news")}>
                    <Newspaper size={14} strokeWidth={1.75}/>
                    <span>Live News</span>
                  </LiquidModePill>
                  <LiquidModePill className={mode === "images" ? "active" : ""} onClick={() => handleModeChange("images")}>
                    <ImageIcon size={14} strokeWidth={1.75}/>
                    <span>Web Images</span>
                  </LiquidModePill>
                  <LiquidModePill className={`voice-clone-mode-btn ${voiceCloneActive ? "active" : ""}`} onClick={() => setVoiceCloneActive(!voiceCloneActive)} title="Enable AI Voice Cloning & Regional Accent Matching">
                    <Radio size={14} strokeWidth={1.75}/>
                    <span>Voice Clone {voiceCloneActive ? "ON" : "OFF"}</span>
                  </LiquidModePill>
                </div>

                {mode === "generate_image" && (
                  <div className="image-studio-controls">
                    <div className="studio-chip-group">
                      <span className="studio-group-label">Style</span>
                      {IMAGE_STYLES.map((st) => (
                        <LiquidModePill
                          key={st.id}
                          baseClass="studio-chip-btn"
                          className={imageStyle === st.id ? "active" : ""}
                          onClick={() => setImageStyle(st.id)}
                        >
                          {st.label}
                        </LiquidModePill>
                      ))}
                    </div>
                    <span className="studio-controls-divider" aria-hidden="true" />
                    <div className="studio-chip-group">
                      <span className="studio-group-label">Ratio</span>
                      {IMAGE_RATIOS.map((rt) => (
                        <LiquidModePill
                          key={rt.id}
                          baseClass="studio-chip-btn"
                          className={`studio-ratio-btn ${imageAspectRatio === rt.id ? "active" : ""}`}
                          onClick={() => setImageAspectRatio(rt.id)}
                        >
                          {rt.label}
                        </LiquidModePill>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hidden File Upload Input */}
                <input ref={fileInputRef} type="file" accept="image/*,.pdf,.txt,.csv,.md,.json,.doc,.docx" style={{ display: "none" }} onChange={handleFileSelect} tabIndex={-1} aria-hidden="true"/>

                {/* Premium Responsive Search Input Box */}
                <form className={`search-box ${isListening ? "listening" : ""} ${attachedFile ? "has-attached" : ""}`} onSubmit={(event) => {
                  event.preventDefault();
                  void submitSearch(query, mode, Boolean(attachedFile));
                }} onPaste={handlePaste}>
                  <div className="search-input-main-row">
                    <Search size={18} strokeWidth={2} className="search-icon black-outline-icon"/>

                    {attachedFile && (<div className="search-attached-chip">
                        {attachedFile.previewUrl ? (<img src={attachedFile.previewUrl} alt={attachedFile.name} className="attached-img-thumb"/>) : (<FileText size={14} className="attached-file-icon"/>)}
                        <span className="attached-file-name" title={attachedFile.name}>
                          {attachedFile.name}
                        </span>
                        <button type="button" className="attached-file-remove" onClick={handleRemoveAttachedFile} title="Remove attachment" aria-label="Remove attachment">
                          <X size={12} strokeWidth={2.5}/>
                        </button>
                      </div>)}

                    <input ref={searchInputRef} value={query} onChange={(e) => handleQueryChange(e.target.value)} placeholder={attachedFile
                  ? "Ask anything about this photo/file or press Enter to describe..."
                  : mode === "generate_image"
                      ? "Describe the custom photo or artwork you want to generate in any language..."
                      : mode === "document"
                          ? "Describe the PDF or Word document to generate (e.g. Resume, Leave Letter, Notes, Invoice)..."
                          : hasConversationView && activeChatId
                              ? "Ask a follow-up in this conversation..."
                              : selectedLanguage.code === "auto"
                                  ? "Ask anything or speak in any Indian language..."
                                  : `Search or ask in ${selectedLanguage.nativeLabel} (${selectedLanguage.label})...`} aria-label="Search query"/>

                {query.length > 0 && !isLoading && (<button type="button" className="clear-query-btn" onClick={() => setQuery("")} aria-label="Clear input">
                    <X size={15} strokeWidth={2}/>
                  </button>)}

                {isListening && (<div className="wave" aria-label="Listening">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>)}
              </div>

              {/* Action Controls Row (Bottom bar on Mobile, Right side on Desktop) */}
              <div className="search-actions-row">
                <div className="search-actions-left">
                  {/* + Upload Photo/File Button */}
                  <button type="button" className="search-attach-btn" onClick={() => fileInputRef.current?.click()} title="Upload photo or file to describe & analyze" aria-label="Upload photo or file">
                    <Plus size={18} strokeWidth={2} className="black-outline-icon"/>
                  </button>

                  <div className="search-divider"/>

                  <LanguageSelectDropdown value={language} onChange={setLanguage} disabled={isLoading}/>
                </div>

                <div className="search-actions-right">
                  <button type="button" className={`mic-button ${isListening ? "recording" : ""}`} onClick={isListening ? stopListening : startListening} aria-label={isListening ? "Stop recording" : "Start voice search"} title={isListening ? "Listening... click to stop" : "Speak query in your language"}>
                    {isListening ? <Square size={13} fill="currentColor"/> : <Mic size={17} strokeWidth={1.75} className="black-outline-icon"/>}
                  </button>

                  <button className="search-submit" type="submit" disabled={isLoading} aria-label="Search">
                    {isLoading ? <LoaderCircle className="spin" size={17} strokeWidth={2}/> : <Send size={17} strokeWidth={2}/>}
                  </button>
                </div>
              </div>
            </form>

            {/* Clean Interactive Suggestions Grid (Only on blank New Chat) */}
            {!hasConversationView && !isLoading && (
              <div className="pro-suggestions-grid">
                <button
                  type="button"
                  className="pro-suggestion-card pastel-dusty-sky"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="suggestion-icon-wrap icon-dusty-sky">
                    <ScanLine size={16} strokeWidth={2} />
                  </div>
                  <div className="suggestion-text">
                    <span className="suggestion-title">Document & Medical Vision</span>
                    <span className="suggestion-desc">Upload report, resume, or bill for voice explanation</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="pro-suggestion-card pastel-mist-mint"
                  onClick={() => {
                    setMode("generate_image");
                    const samplePrompt = "Serene Himalayan mountain lake at golden sunrise, photorealistic editorial landscape";
                    setQuery(samplePrompt);
                    setTimeout(() => searchInputRef.current?.focus(), 60);
                  }}
                >
                  <div className="suggestion-icon-wrap icon-mist-mint">
                    <Wand2 size={16} strokeWidth={2} />
                  </div>
                  <div className="suggestion-text">
                    <span className="suggestion-title">AI Studio Photo Generator</span>
                    <span className="suggestion-desc">Create custom photos &amp; artwork in Hindi, Bengali or English</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="pro-suggestion-card pastel-wisteria"
                  onClick={() => {
                    setMode("document");
                    const sampleDocPrompt = "Create a professional full-stack developer resume template with skills table and project highlights";
                    setQuery(sampleDocPrompt);
                    setTimeout(() => searchInputRef.current?.focus(), 60);
                  }}
                >
                  <div className="suggestion-icon-wrap icon-wisteria">
                    <FileDown size={16} strokeWidth={2} />
                  </div>
                  <div className="suggestion-text">
                    <span className="suggestion-title">PDF &amp; Word Doc Maker</span>
                    <span className="suggestion-desc">Draft &amp; export resumes, letters, invoices &amp; notes as PDF/DOCX</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="pro-suggestion-card pastel-desert-clay"
                  onClick={() => {
                    const q = "Plan a productive workday around today's commute and meetings";
                    setLanguage("auto");
                    setQuery(q);
                    void submitSearch(q, mode, false, "auto");
                  }}
                >
                  <div className="suggestion-icon-wrap icon-desert-clay">
                    <Compass size={16} strokeWidth={2} />
                  </div>
                  <div className="suggestion-text">
                    <span className="suggestion-title">Daily Plan & Commute</span>
                    <span className="suggestion-desc">Optimize transit schedule and afternoon priorities</span>
                  </div>
                </button>
              </div>
            )}

            <div className="search-meta modern-search-meta">
              <span className="meta-item">
                <Languages size={13} strokeWidth={1.75} className="black-outline-icon"/> {selectedLanguage.code === "auto" ? "Auto-Detecting 13+ Languages" : `${selectedLanguage.nativeLabel} (${selectedLanguage.label})`}
              </span>
              <span className="meta-separator">•</span>
              <span className="meta-item">
                <span>Press <strong>Enter ↵</strong> to search</span>
              </span>
              <span className="meta-separator">•</span>
              <span className="meta-item">
                <span>Drop or paste files to analyze</span>
              </span>
              {isListening && (<span className="recording-label">
                  <span className="recording-pulse-dot"/> Listening… speak naturally in your Indian language
                </span>)}
              {isTranscribing && (<span className="recording-label" style={{ color: "#059669" }}>
                  <span className="recording-pulse-dot" style={{ background: "#059669" }}/> Neural Whisper: Detecting spoken language…
                </span>)}
              {voiceCloneActive && (<>
                  <span className="meta-separator">•</span>
                  <span className="meta-item voice-clone-badge">
                    <AudioWaveform size={13} strokeWidth={1.75} className="black-outline-icon"/>
                    <span>
                      {isCloningVoice
                ? "Analyzing Acoustic DNA…"
                : matchedVoiceProfile
                    ? `Voice: ${matchedVoiceProfile.name}`
                    : "Voice Clone Active"}
                    </span>
                  </span>
                </>)}
            </div>
          </section>

          {error && (<div className="error-banner">
              <div className="error-content">
                <CircleHelp size={18}/>
                <span>{error}</span>
              </div>
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={16}/>
              </button>
            </div>)}

          {isLoading && <LoadingAnswer />}

          {result && !isLoading && (<ResultPanel result={result} sourceOpen={sourceOpen} setSourceOpen={setSourceOpen} whyOpen={whyOpen} setWhyOpen={setWhyOpen} isSpeaking={isSpeaking} speakAnswer={() => {
                if (isSpeaking) {
                    stopAudio();
                } else {
                    const textToSpeak = result.spokenExplanation || result.executiveSummary || result.answer;
                    const targetVoiceId = voiceCloneActive && matchedVoiceProfile ? matchedVoiceProfile.id : undefined;
                    void speak(textToSpeak, result.language, targetVoiceId, audioSpeed);
                }
            }} submitSearch={submitSearch} copied={copied} onCopy={handleCopy} onExportDoc={handleExportDoc} exportToast={exportToast} audioSpeed={audioSpeed} setAudioSpeed={(spd) => {
                setAudioSpeed(spd);
                setSpeed(spd);
            }} resultTranslateKey={`result::${result?.query || "current"}`} openTranslateKey={translateModalTarget?.messageKey || null} onToggleTranslateMenu={handleToggleTranslateMenu} onSelectTranslateLang={handleTranslateMessage} onDismissTranslation={handleDismissTranslation} translationEntry={messageTranslations[`result::${result?.query || "current"}`]} onSpeakTranslated={(txt, langCode) => {
                if (isSpeaking) {
                    stopAudio();
                } else {
                    void speak(txt, langCode, undefined, audioSpeed);
                }
            }}/>)}

          {/* ChatGPT / Gemini Live Saved Multi-Turn Thread View (Zero Re-search on Open) */}
          {!result && !isLoading && activeMessages.length > 0 && (
            <section className="saved-thread-container">
              <div className="saved-thread-list">
                {activeMessages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  const msgSources = Array.isArray(msg.sources) ? msg.sources : [];
                  const msgKey = `thread::${activeChatId || activeSessionMeta?.id || "session"}::${idx}`;
                  const translationEntry = messageTranslations[msgKey];
                  return (
                    <div key={`saved-msg-${idx}`} className={`saved-thread-turn ${isUser ? "is-user" : "is-assistant"}`}>
                      {isUser ? (
                        <div className="saved-user-bubble">
                          <span className="saved-turn-label">You</span>
                          {msg.attachment && (
                            String(msg.attachment.type || "").startsWith("image/") && (msg.attachment.previewUrl || msg.attachment.data) ? (
                              <div className="saved-user-attachment-img-wrap">
                                <img
                                  src={msg.attachment.previewUrl || msg.attachment.data}
                                  alt={msg.attachment.name || "Uploaded photo"}
                                  className="saved-user-attachment-img"
                                />
                                <span className="saved-user-attachment-caption">{msg.attachment.name}</span>
                              </div>
                            ) : (
                              <div className="saved-user-file-chip">
                                <span className="saved-file-chip-icon">
                                  <FileText size={14} strokeWidth={2} />
                                </span>
                                <div className="saved-file-chip-meta">
                                  <span className="saved-file-chip-name">{msg.attachment.name || "Uploaded document"}</span>
                                  <span className="saved-file-chip-sub">
                                    {String(msg.attachment.type || "").includes("pdf")
                                      ? "PDF Document"
                                      : String(msg.attachment.type || "").startsWith("image/")
                                      ? "Photo Attachment"
                                      : "Document"}
                                    {msg.attachment.size ? ` • ${formatReadableFileSize(msg.attachment.size)}` : ""}
                                  </span>
                                </div>
                              </div>
                            )
                          )}
                          <p className="saved-user-text">{msg.content}</p>
                        </div>
                      ) : (
                        <div className="saved-assistant-card">
                          <div className="saved-assistant-header">
                            <div className="saved-assistant-brand">
                              <Sparkles size={14} className="text-[#d35b37]" />
                              <span>{isLiveSessionView ? "Indica Live" : "Indica"}</span>
                              {msg.result?.documentCategory && (
                                <span className="saved-doc-category-pill">
                                  <FileText size={11} />
                                  <span>{msg.result.documentCategory.replace(/_/g, " ")}</span>
                                </span>
                              )}
                            </div>
                            <div className="saved-assistant-actions">
                              <TranslateDropdownControl
                                messageKey={msgKey}
                                text={msg.content}
                                isOpen={translateModalTarget?.messageKey === msgKey}
                                onToggleOpen={handleToggleTranslateMenu}
                                translationEntry={translationEntry}
                                triggerClassName="saved-mini-btn"
                                iconSize={13}
                              />
                              {(msg.result?.isGeneratedDocument || msg.result?.mode === "document" || activeSessionMeta?.mode === "document" || msg.result?.documentTemplate || /\b(?:resume|cv|curriculum vitae|offer letter|cover letter|invoice|application letter|bio-?data)\b/i.test(activeSessionMeta?.query || "")) && (
                                <>
                                  <button
                                    type="button"
                                    className="saved-mini-btn"
                                    onClick={() => void handleExportDoc("pdf", {
                                      title: msg.result?.documentTitle || msg.result?.documentTemplate?.title || activeSessionMeta?.title || activeSessionMeta?.query || "Indica Document",
                                      subtitle: `Language: ${languageByCode(msg.language || activeSessionMeta?.language || language).label}`,
                                      content: msg.content,
                                      executiveSummary: msg.result?.executiveSummary || "",
                                      sources: msgSources,
                                      category: msg.result?.documentCategory || msg.result?.documentTemplate?.type || "generated_document",
                                    })}
                                    title="Download PDF"
                                  >
                                    <FileDown size={13} />
                                    <span>PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="saved-mini-btn"
                                    onClick={() => void handleExportDoc("docx", {
                                      title: msg.result?.documentTitle || msg.result?.documentTemplate?.title || activeSessionMeta?.title || activeSessionMeta?.query || "Indica Document",
                                      subtitle: `Language: ${languageByCode(msg.language || activeSessionMeta?.language || language).label}`,
                                      content: msg.content,
                                      executiveSummary: msg.result?.executiveSummary || "",
                                      sources: msgSources,
                                      category: msg.result?.documentCategory || msg.result?.documentTemplate?.type || "generated_document",
                                    })}
                                    title="Download Word (.docx)"
                                  >
                                    <FileText size={13} />
                                    <span>Word</span>
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                className="saved-mini-btn"
                                onClick={() => {
                                  if (isSpeaking) {
                                    stopAudio();
                                  } else {
                                    void speak(msg.content, msg.language || activeSessionMeta?.language || language, undefined, audioSpeed);
                                  }
                                }}
                                title="Listen"
                              >
                                <Volume2 size={13} />
                                <span>Listen</span>
                              </button>
                              <button
                                type="button"
                                className="saved-mini-btn"
                                onClick={() => handleCopy(msg.content)}
                                title="Copy"
                              >
                                <Copy size={13} />
                                <span>Copy</span>
                              </button>
                            </div>
                          </div>
                          {msg.result?.generatedImage?.dataUrl ? (
                            <div className="generated-image-card" style={{ marginBottom: 14 }}>
                              <div className="generated-image-header">
                                <div className="generated-image-title-wrap">
                                  <Wand2 size={15} className="text-[#d35b37]" />
                                  <span>AI Studio Artwork</span>
                                  {msg.result.generatedImage.style && (
                                    <span className="saved-doc-category-pill">{msg.result.generatedImage.style.replace(/_/g, " ")}</span>
                                  )}
                                </div>
                                <span className="generated-provider-pill">{msg.result.generatedImage.provider || "Indica AI Studio"}</span>
                              </div>
                              <div className="generated-image-frame">
                                <img
                                  src={msg.result.generatedImage.dataUrl}
                                  alt={msg.result.generatedImage.prompt || "Generated artwork"}
                                  className="generated-image-el"
                                />
                              </div>
                              <div className="generated-image-footer">
                                <div className="generated-prompt-meta">
                                  {msg.result.generatedImage.width && msg.result.generatedImage.height && (
                                    <strong>{msg.result.generatedImage.width} × {msg.result.generatedImage.height}</strong>
                                  )}
                                  {(msg.result.generatedImage.enhancedPrompt || msg.result.generatedImage.prompt) && (
                                    <span>{msg.result.generatedImage.enhancedPrompt || msg.result.generatedImage.prompt}</span>
                                  )}
                                </div>
                                <div className="generated-image-actions">
                                  <button
                                    type="button"
                                    className="studio-action-btn"
                                    onClick={() => void submitSearch(msg.result.generatedImage.prompt || activeSessionMeta?.query || "", "generate_image", false, msg.language || activeSessionMeta?.language || language)}
                                  >
                                    <RefreshCw size={13} />
                                    <span>Regenerate</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="studio-action-btn primary"
                                    onClick={() => downloadImageDataUrl(msg.result.generatedImage.dataUrl, msg.result.generatedImage.prompt || "indica-image")}
                                  >
                                    <Download size={13} />
                                    <span>Download Image</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (msg.result?.mode === "generate_image" || /AI Studio Image Generated/i.test(msg.content || "")) ? (
                            <div className="doc-export-banner" style={{ marginBottom: 14 }}>
                              <div className="doc-export-banner-left">
                                <div className="doc-export-icon-wrap">
                                  <Wand2 size={18} />
                                </div>
                                <div>
                                  <strong>Previous Image Preview Not Cached</strong>
                                  <small>This older history item only saved metadata. Regenerate once to preview &amp; download the image directly.</small>
                                </div>
                              </div>
                              <div className="doc-export-banner-actions">
                                <button
                                  type="button"
                                  className="export-pdf-btn"
                                  onClick={() => {
                                    const reqMatch = String(msg.content || "").match(/\*\*Original Request:\*\*\s*(.+)/i);
                                    const restorePrompt = msg.result?.generatedImage?.prompt || reqMatch?.[1]?.trim() || activeSessionMeta?.query || "";
                                    if (restorePrompt) {
                                      void submitSearch(restorePrompt, "generate_image", false, msg.language || activeSessionMeta?.language || language, null, activeChatId || activeSessionMeta?.id || null);
                                    }
                                  }}
                                >
                                  <RefreshCw size={14} />
                                  <span>Regenerate &amp; Save Image</span>
                                </button>
                              </div>
                            </div>
                          ) : null}
                          {msg.result?.documentTemplate && (
                            <DocumentTemplateShowcase
                              template={msg.result.documentTemplate}
                              answerText={msg.content}
                              languageLabel={languageByCode(msg.language || activeSessionMeta?.language || language).label}
                              onExportDoc={handleExportDoc}
                              sources={msgSources}
                            />
                          )}
                          {(msg.result?.isGeneratedDocument || msg.result?.mode === "document" || (activeSessionMeta?.mode === "document" && !msg.result?.generatedImage)) && !msg.result?.documentTemplate && (
                            <div className="doc-export-banner" style={{ marginBottom: 14 }}>
                              <div className="doc-export-banner-left">
                                <div className="doc-export-icon-wrap">
                                  <FileDown size={18} />
                                </div>
                                <div>
                                  <strong>{msg.result?.documentTitle || activeSessionMeta?.title || activeSessionMeta?.query || "Ready-to-Export Document"}</strong>
                                  <small>Formatted for A4 PDF &amp; Editable Word (.docx) • Supports English &amp; Indic Scripts</small>
                                </div>
                              </div>
                              <div className="doc-export-banner-actions">
                                <button
                                  type="button"
                                  className="export-pdf-btn"
                                  onClick={() => void handleExportDoc("pdf", {
                                    title: msg.result?.documentTitle || activeSessionMeta?.title || activeSessionMeta?.query || "Indica Document",
                                    subtitle: `Language: ${languageByCode(msg.language || activeSessionMeta?.language || language).label}`,
                                    content: msg.content,
                                    executiveSummary: msg.result?.executiveSummary || "",
                                    sources: msgSources,
                                    category: msg.result?.documentCategory || "generated_document",
                                  })}
                                >
                                  <FileDown size={14} />
                                  <span>Download PDF</span>
                                </button>
                                <button
                                  type="button"
                                  className="export-docx-btn"
                                  onClick={() => void handleExportDoc("docx", {
                                    title: msg.result?.documentTitle || activeSessionMeta?.title || activeSessionMeta?.query || "Indica Document",
                                    subtitle: `Language: ${languageByCode(msg.language || activeSessionMeta?.language || language).label}`,
                                    content: msg.content,
                                    executiveSummary: msg.result?.executiveSummary || "",
                                    sources: msgSources,
                                    category: msg.result?.documentCategory || "generated_document",
                                  })}
                                >
                                  <FileText size={14} />
                                  <span>Download Word (.docx)</span>
                                </button>
                              </div>
                            </div>
                          )}
                          <FormattedAnswer text={msg.content} />
                          <InlineTranslatedBlock
                            messageKey={msgKey}
                            originalText={msg.content}
                            entry={translationEntry}
                            onRetry={handleTranslateMessage}
                            onDismiss={handleDismissTranslation}
                            onSpeak={(txt, langCode) => {
                              if (isSpeaking) {
                                stopAudio();
                              } else {
                                void speak(txt, langCode, undefined, audioSpeed);
                              }
                            }}
                            isSpeaking={isSpeaking}
                            onCopy={handleCopy}
                          />
                          {msgSources.length > 0 && (
                            <div className="citation-row" style={{ marginTop: 12 }}>
                              <span className="citation-label">Sources:</span>
                              {msgSources.map((source, sIdx) => (
                                <a href={source.url} target="_blank" rel="noreferrer" key={source.id || sIdx} className="citation">
                                  [{sIdx + 1}] {source.publisher || source.title}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Legacy Pre-Archive Inquiry View (Never silently re-sends on click) */}
          {!result && !isLoading && activeMessages.length === 0 && unarchivedLegacyItem && (
            <section className="saved-thread-container">
              <div className="saved-legacy-archive-card">
                <div className="saved-legacy-badge">
                  <Sparkles size={14} />
                  <span>Saved Question from Past History</span>
                </div>
                <h2 className="saved-legacy-question">{unarchivedLegacyItem.title || unarchivedLegacyItem.query}</h2>
                <p className="saved-legacy-note">
                  This older item only saved your search question before full conversation archiving was enabled. It will not re-search automatically unless you request it below.
                </p>
                <div className="saved-legacy-actions">
                  <button
                    type="button"
                    className="saved-legacy-fetch-btn"
                    onClick={() => void submitSearch(unarchivedLegacyItem.query, unarchivedLegacyItem.mode || "ai", false, unarchivedLegacyItem.language || "auto", null, unarchivedLegacyItem.id)}
                  >
                    <Sparkles size={15} />
                    <span>Load &amp; Archive Answer Now</span>
                  </button>
                  <button
                    type="button"
                    className="saved-legacy-new-btn"
                    onClick={newConversation}
                  >
                    Start New Chat
                  </button>
                </div>
              </div>
            </section>
          )}
            </div>
          );
        })()}
      </section>

      {/* System Diagnostics Modal */}
      {showDiagnostics && (<div className="auth-modal-overlay" onClick={() => setShowDiagnostics(false)}>
          <div className="diagnostics-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="diag-header">
              <div className="diag-title">
                <Activity size={18}/>
                <h3>Indica System Diagnostics & Latency</h3>
              </div>
              <button className="auth-modal-close" onClick={() => setShowDiagnostics(false)}>
                ✕
              </button>
            </div>

            <div className="diag-grid">
              <div className="diag-item">
                <span className="diag-label">Search Aggregator</span>
                <strong className="status-online">Tavily + Wikipedia + DDG (Active)</strong>
                <small>Average response time: 320ms</small>
              </div>
              <div className="diag-item">
                <span className="diag-label">Language Synthesis</span>
                <strong className="status-online">Groq Cloud (Ultra-fast LLM)</strong>
                <small>Indian token throughput: 180 tokens/sec</small>
              </div>
              <div className="diag-item">
                <span className="diag-label">Voice Synthesis</span>
                <strong className="status-online">ElevenLabs Multilingual v2 (Active)</strong>
                <small>Voice: Jessica (Energetic Conversational Voice)</small>
              </div>
              <div className="diag-item">
                <span className="diag-label">Speech Recognition</span>
                <strong className="status-online">Web Speech API (Indic Speech Code)</strong>
                <small>Active locale: {selectedLanguage.speechCode}</small>
              </div>
            </div>

            <div className="diag-footer">
              <ShieldCheck size={16}/>
              <span>All 22+ Scheduled Indian languages & dialects operational with zero data logging.</span>
            </div>
          </div>
        </div>)}

      {/* Active Conversation Topbar 3-Dots Context Menu */}
      <ConversationActionMenu
        isOpen={Boolean(convMenuAnchor)}
        anchorRect={convMenuAnchor}
        isPinned={Boolean(activeHistoryItem?.pinned)}
        onClose={() => setConvMenuAnchor(null)}
        onPinToggle={activeHistoryItem ? () => togglePinHistoryItem?.(activeHistoryItem.id) : undefined}
        onCopy={() => {
          const textToCopy = result?.answer || query || "";
          if (textToCopy) handleCopy(textToCopy);
        }}
        onDelete={() => {
          if (activeHistoryItem) {
            setPendingDeleteActiveChat(activeHistoryItem);
          } else {
            newConversation();
          }
        }}
      />

      {/* Active Conversation ChatGPT-style Red Delete Confirmation Modal */}
      <DeleteChatModal
        isOpen={Boolean(pendingDeleteActiveChat)}
        title="Delete chat?"
        itemLabel={pendingDeleteActiveChat?.title || pendingDeleteActiveChat?.query}
        confirmLabel="Delete"
        onCancel={() => setPendingDeleteActiveChat(null)}
        onConfirm={() => {
          if (pendingDeleteActiveChat) {
            deleteHistoryItem?.(pendingDeleteActiveChat.id);
            setPendingDeleteActiveChat(null);
            newConversation();
          }
        }}
      />

      {/* Viewport Centered Popup Modal for Translating Specific Messages */}
      <TranslateLanguageModal
        target={translateModalTarget}
        activeLangCode={translateModalTarget ? (messageTranslations[translateModalTarget.messageKey]?.targetLang || "") : ""}
        onClose={() => setTranslateModalTarget(null)}
        onSelectLanguage={handleTranslateMessage}
      />
    </main>);
});
function BrandMark({ onReturnHome }) {
    if (onReturnHome) {
        return (
          <div
            className="designer-brand-wordmark"
            onClick={onReturnHome}
            style={{ cursor: "pointer" }}
            role="button"
            tabIndex={0}
            aria-label="Return to Indica home"
          >
            <span className="wordmark-main">
              Indic<span className="wordmark-highlight">a</span>
            </span>
            <span className="wordmark-badge">AI</span>
          </div>
        );
    }
    return (
      <Link href="/" className="designer-brand-wordmark" aria-label="Indica AI home">
        <span className="wordmark-main">
          Indic<span className="wordmark-highlight">a</span>
        </span>
        <span className="wordmark-badge">AI</span>
      </Link>
    );
}
function LoadingAnswer() {
    return (<section className="answer-layout loading-layout" aria-live="polite">
      <div className="results-main">
        <div className="answer-card skeleton-card">
          <div className="skeleton-header">
            <span className="skeleton line-badge"/>
            <span className="skeleton line-pill"/>
          </div>
          <span className="skeleton line-xl" style={{ height: 20, marginTop: 16 }}/>
          <span className="skeleton line-lg"/>
          <span className="skeleton line-xl"/>
          <span className="skeleton line-md"/>
          <div className="skeleton-grid-2">
            <span className="skeleton line-block"/>
            <span className="skeleton line-block"/>
          </div>
        </div>
      </div>
      <aside className="results-side skeleton-card">
        <span className="skeleton line-md"/>
        <span className="skeleton line-lg"/>
        <span className="skeleton line-block" style={{ height: 110, marginTop: 12 }}/>
      </aside>
    </section>);
}
function cleanMathAndLatex(raw) {
    if (!raw)
        return "";
    let clean = raw;
    // Convert LaTeX fractions: \frac{a}{b} -> (a / b)
    clean = clean.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 / $2)");
    // Convert standard LaTeX symbols into clean human symbols
    clean = clean.replace(/\\times/g, "×");
    clean = clean.replace(/\\div/g, "÷");
    clean = clean.replace(/\\pm/g, "±");
    clean = clean.replace(/\\leq/g, "≤");
    clean = clean.replace(/\\geq/g, "≥");
    clean = clean.replace(/\\neq/g, "≠");
    clean = clean.replace(/\\approx/g, "≈");
    clean = clean.replace(/\\implies/g, "→");
    clean = clean.replace(/\\rightarrow/g, "→");
    clean = clean.replace(/\\%/g, "%");
    clean = clean.replace(/\\cdot/g, "·");
    clean = clean.replace(/\\text\{([^}]+)\}/g, "$1");
    clean = clean.replace(/\\textbf\{([^}]+)\}/g, "**$1**");
    clean = clean.replace(/\\textit\{([^}]+)\}/g, "*$1*");
    // Remove LaTeX wrappers \[ \] and \( \)
    clean = clean.replace(/\\\[\s*/g, " ");
    clean = clean.replace(/\s*\\\]/g, " ");
    clean = clean.replace(/\\\(\s*/g, " ");
    clean = clean.replace(/\s*\\\)/g, " ");
    // Remove $$ or $ wrappers
    clean = clean.replace(/\$\$([^$]+)\$\$/g, "$1");
    clean = clean.replace(/\$([^$]+)\$/g, "$1");
    // Clean double spaces created by delimiter removal
    clean = clean.replace(/[ \t]{2,}/g, " ");
    return clean;
}
function FormattedInline({ text }) {
    const sanitized = cleanMathAndLatex(text);
    const parts = sanitized.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
    return (<>
      {parts.map((part, index) => {
            if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
                return <strong key={index} className="answer-bold-text">{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
                return <em key={index}>{part.slice(1, -1)}</em>;
            }
            if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
                return (<code key={index} className="inline-code">
              {part.slice(1, -1)}
            </code>);
            }
            return part;
        })}
    </>);
}
function parseMarkdownBlocks(rawText) {
    // Some model responses arrive with JSON-escaped line breaks still in the text.
    // Restore those before parsing so headings, lists, and tables become real blocks.
    const normalizedText = String(rawText || "")
        .replace(/\\r\\n|\\n|\\r/g, "\n")
        .replace(/\\t/g, "  ");
    const sanitized = cleanMathAndLatex(normalizedText);
    const lines = sanitized.replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let i = 0;
    while (i < lines.length) {
        const rawLine = lines[i];
        const trimmed = rawLine.trim();
        if (!trimmed) {
            i++;
            continue;
        }
        // 1. Code Block
        if (trimmed.startsWith("```")) {
            const codeLines = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i]);
                i++;
            }
            if (i < lines.length)
                i++; // skip closing ```
            blocks.push({ type: "code", code: codeLines.join("\n") });
            continue;
        }
        // 2. Horizontal Rule '---', '***', '___'
        if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
            blocks.push({ type: "hr" });
            i++;
            continue;
        }
        // 3. Final Answer Solution Highlight Box
        if (trimmed.startsWith("✅") || trimmed.includes("✅ **Answer") || trimmed.includes("✅ **উত্তর") || trimmed.includes("✅ **उत्तर") || trimmed.toLowerCase().startsWith("**final solution") || trimmed.toLowerCase().startsWith("**solution:")) {
            blocks.push({ type: "final-answer", text: trimmed.replace(/^✅\s*/, "") });
            i++;
            continue;
        }
        // 4. Shortcut / Key Takeaway Trick Box
        if (trimmed.startsWith("👉") || trimmed.startsWith("💡") || trimmed.includes("Shortcut Trick") || trimmed.includes("Shortcut Formula") || trimmed.includes("Analytical Shortcut") || trimmed.toLowerCase().startsWith("**analytical")) {
            blocks.push({ type: "shortcut", text: trimmed.replace(/^[👉💡]\s*/, "") });
            i++;
            continue;
        }
        // 5. Markdown Table: Check for | Header 1 | Header 2 | followed by |---|---|
        if (trimmed.startsWith("|") && trimmed.endsWith("|") && i + 1 < lines.length && lines[i + 1].trim().includes("|-")) {
            const headerCells = trimmed.slice(1, -1).split("|").map((c) => c.trim());
            i += 2; // skip header and delimiter row
            const rows = [];
            while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
                const rowCells = lines[i].trim().slice(1, -1).split("|").map((c) => c.trim());
                rows.push(rowCells);
                i++;
            }
            blocks.push({ type: "table", headers: headerCells, rows });
            continue;
        }
        // 5b. ASCII Tree / Mindmap / Flowchart: lines with tree connectors (├──, └──, │, ───, ──>)
        if (lines[i].includes("├──") || lines[i].includes("└──") || lines[i].includes("───") || lines[i].includes("-->") || (lines[i].includes("│") && !lines[i].includes("|"))) {
            const treeLines = [];
            while (i < lines.length && (lines[i].includes("├──") || lines[i].includes("└──") || lines[i].includes("─") || lines[i].includes("│") || lines[i].includes("-->") || lines[i].trim() === "")) {
                treeLines.push(lines[i]);
                i++;
            }
            if (treeLines.length > 0) {
                blocks.push({ type: "code", code: treeLines.join("\n") });
                continue;
            }
        }
        // 6. Headings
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
        // 7. Blockquote: '> '
        if (trimmed.startsWith(">")) {
            const quoteLines = [];
            while (i < lines.length && lines[i].trim().startsWith(">")) {
                quoteLines.push(lines[i].trim().replace(/^>\s*/, ""));
                i++;
            }
            blocks.push({ type: "quote", text: quoteLines.join(" ") });
            continue;
        }
        // 8. Bullet List: '- ', '* ', '• '
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
            const items = [];
            while (i < lines.length) {
                const lineTrimmed = lines[i].trim();
                if (lineTrimmed.startsWith("- ") || lineTrimmed.startsWith("* ") || lineTrimmed.startsWith("• ")) {
                    items.push(lineTrimmed.replace(/^[-*•]\s+/, ""));
                    i++;
                }
                else if (lineTrimmed.startsWith("  - ") || lineTrimmed.startsWith("  * ") || lineTrimmed.startsWith("    - ")) {
                    items.push(lineTrimmed.replace(/^\s*[-*•]\s+/, ""));
                    i++;
                }
                else {
                    break;
                }
            }
            blocks.push({ type: "bullets", items });
            continue;
        }
        // 9. Numbered List: '1. ', '2. ', '3. '
        if (/^\d+[\.\)]\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^\d+[\.\)]\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^\d+[\.\)]\s+/, ""));
                i++;
            }
            blocks.push({ type: "numbers", items });
            continue;
        }
        // 10. Standalone Math Calculation Line (e.g. '100 + 25 = 125')
        const mathOnlyRegex = /^[\d\s\+\-\*\×\/\÷\(\)\=\.\,\%\$\₹]+$/;
        if (mathOnlyRegex.test(trimmed) && trimmed.includes("=")) {
            blocks.push({ type: "math", text: trimmed });
            i++;
            continue;
        }
        // 11. Regular Paragraph
        const paraLines = [];
        while (i < lines.length &&
            lines[i].trim() &&
            !lines[i].trim().startsWith("#") &&
            !lines[i].trim().startsWith("- ") &&
            !lines[i].trim().startsWith("* ") &&
            !lines[i].trim().startsWith("• ") &&
            !/^\d+[\.\)]\s+/.test(lines[i].trim()) &&
            !lines[i].trim().startsWith(">") &&
            !lines[i].trim().startsWith("```") &&
            !lines[i].trim().startsWith("✅") &&
            !lines[i].trim().startsWith("👉") &&
            !lines[i].trim().startsWith("💡") &&
            !lines[i].trim().toLowerCase().startsWith("**final solution") &&
            !lines[i].trim().toLowerCase().startsWith("**analytical") &&
            lines[i].trim() !== "---" &&
            lines[i].trim() !== "***" &&
            lines[i].trim() !== "___") {
            paraLines.push(lines[i].trim());
            i++;
        }
        if (paraLines.length > 0) {
            blocks.push({ type: "paragraph", text: paraLines.join(" ") });
        }
    }
    return blocks;
}
const FormattedAnswer = React.memo(function FormattedAnswer({ text }) {
    const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);
    return (<div className="answer-copy">
      {blocks.map((block, idx) => {
            switch (block.type) {
                case "hr":
                    return <hr key={idx} className="answer-clean-hr"/>;
                case "final-answer":
                    return (<div key={idx} className="answer-final-box">
                <div className="answer-final-badge">
                  <CheckCircle2 size={18} className="answer-final-icon"/>
                  <span>Final Solution</span>
                </div>
                <div className="answer-final-text">
                  <FormattedInline text={block.text}/>
                </div>
              </div>);
                case "shortcut":
                    return (<div key={idx} className="answer-shortcut-box">
                <div className="answer-shortcut-badge">
                  <Zap size={16} className="answer-shortcut-icon"/>
                  <span>Key Insight / Fast Shortcut</span>
                </div>
                <div className="answer-shortcut-text">
                  <FormattedInline text={block.text}/>
                </div>
              </div>);
                case "code":
                    return (<div key={idx} className="answer-code-card">
                <div className="answer-code-body">
                  {block.code.split("\n").map((cline, cIdx) => (<div key={cIdx} className="answer-code-line">
                      <span className="code-line-text">{cline}</span>
                    </div>))}
                </div>
              </div>);
                case "quote":
                    return (<div key={idx} className="answer-callout-card">
                <div className="callout-accent-icon">
                  <Sparkles size={16}/>
                </div>
                <div className="callout-body">
                  <FormattedInline text={block.text}/>
                </div>
              </div>);
                case "h1":
                case "h2":
                    return (<h3 key={idx} className="answer-heading">
                <span className="heading-accent"/>
                <FormattedInline text={block.text}/>
              </h3>);
                case "h3":
                case "h4":
                    return (<h4 key={idx} className="answer-step-title">
                <FormattedInline text={block.text}/>
              </h4>);
                case "math":
                    return (<div key={idx} className="answer-math-centered-line">
                <span>{block.text}</span>
              </div>);
                case "bullets":
                    return (<ul key={idx} className="answer-bullet-list">
                {block.items.map((item, liIdx) => (<li key={liIdx} className="answer-bullet-item">
                    <span className="bullet-dot"/>
                    <span className="bullet-text">
                      <FormattedInline text={item}/>
                    </span>
                  </li>))}
              </ul>);
                case "numbers":
                    return (<div key={idx} className="answer-steps-container">
                {block.items.map((item, sIdx) => (<div key={sIdx} className="answer-step-card">
                    <span className="step-badge">{sIdx + 1}</span>
                    <div className="step-content">
                      <FormattedInline text={item}/>
                    </div>
                  </div>))}
              </div>);
                case "table":
                    return (<div key={idx} className="answer-table-wrapper">
                <table className="answer-custom-table">
                  {block.headers.length > 0 && (<thead>
                      <tr>
                        {block.headers.map((h, hIdx) => (<th key={hIdx}>
                            <FormattedInline text={h}/>
                          </th>))}
                      </tr>
                    </thead>)}
                  <tbody>
                    {block.rows.map((row, rIdx) => (<tr key={rIdx}>
                        {row.map((cell, cIdx) => (<td key={cIdx}>
                            <FormattedInline text={cell}/>
                          </td>))}
                      </tr>))}
                  </tbody>
                </table>
              </div>);
                case "paragraph":
                default:
                    return (<p key={idx} className="answer-paragraph">
                <FormattedInline text={block.text}/>
              </p>);
            }
        })}
    </div>);
});
const VisualGallery = React.memo(function VisualGallery({ images, query }) {
    const [selectedImage, setSelectedImage] = useState(null);
    if (!images || images.length === 0)
        return null;
    return (<section className="visual-gallery-section">
      <div className="visual-gallery-header">
        <div className="visual-gallery-title">
          <ImageIcon size={16}/>
          <span>Verified Visual Media ({images.length})</span>
        </div>
        <small className="visual-gallery-sub">Live crawled imagery for &ldquo;{query}&rdquo;</small>
      </div>

      <div className="visual-gallery-grid">
        {images.map((img, idx) => (<div key={idx} className="visual-item-card" onClick={() => setSelectedImage(img)} role="button" tabIndex={0} title={img.alt || "Click to enlarge"}>
            <div className="visual-thumb-wrapper">
              <img src={img.url} alt={img.alt || `Visual reference ${idx + 1}`} className="visual-thumb-img" loading="lazy" onError={(e) => {
                e.target.closest(".visual-item-card")?.classList.add("img-hidden");
            }}/>
              <div className="visual-overlay">
                <span className="visual-badge">
                  <ExternalLink size={12}/> View
                </span>
              </div>
            </div>
            {img.alt && (<div className="visual-card-caption">
                <span className="visual-card-text">{img.alt}</span>
                <small className="visual-card-domain">{img.attribution || "Web Reference"}</small>
              </div>)}
          </div>))}
      </div>

      {/* Lightbox Modal */}
      {selectedImage && (<div className="lightbox-overlay" onClick={() => setSelectedImage(null)}>
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={() => setSelectedImage(null)} aria-label="Close image">
              ✕
            </button>
            <div className="lightbox-img-wrapper">
              <img src={selectedImage.url} alt={selectedImage.alt}/>
            </div>
            <div className="lightbox-footer">
              <div className="lightbox-info">
                <strong>{selectedImage.alt || query}</strong>
                <small>{selectedImage.attribution}</small>
              </div>
              <a href={selectedImage.sourceUrl} target="_blank" rel="noreferrer" className="lightbox-external-btn">
                <span>Open Original Page</span>
                <ArrowUpRight size={14}/>
              </a>
            </div>
          </div>
        </div>)}
    </section>);
});
const ResultPanel = React.memo(function ResultPanel({
    result,
    sourceOpen,
    setSourceOpen,
    whyOpen,
    setWhyOpen,
    isSpeaking,
    speakAnswer,
    submitSearch,
    copied,
    onCopy,
    onExportDoc,
    exportToast,
    audioSpeed,
    setAudioSpeed,
    resultTranslateKey,
    openTranslateKey,
    onToggleTranslateMenu,
    onSelectTranslateLang,
    onDismissTranslation,
    translationEntry,
    onSpeakTranslated,
}) {
    const [reasoningOpen, setReasoningOpen] = useState(true);
    const [showOcrText, setShowOcrText] = useState(false);

    // Defensive normalization so cached/partial snapshots never crash on .length
    const safeImages = Array.isArray(result?.images) ? result.images : [];
    const safeSources = Array.isArray(result?.sources) ? result.sources : [];
    const safeKeyFacts = Array.isArray(result?.keyFacts) ? result.keyFacts : [];
    const safeRelated = Array.isArray(result?.related) ? result.related : [];
    const safeReasoningSteps = Array.isArray(result?.reasoningSteps) ? result.reasoningSteps : [];
    const safeConfidence = result?.confidence || "high";
    const safeWhy = result?.whyThisAnswer || "Synthesized using Indica multilingual intelligence and verified context.";

    return (<section className="answer-layout">
      <div className="results-main">
        {/* Audio Controller Banner */}
        <div className={`audio-player-banner ${isSpeaking ? "playing" : ""}`}>
          <div className="audio-player-left">
            <button onClick={speakAnswer} className={`audio-play-trigger ${isSpeaking ? "active" : ""}`} aria-label={isSpeaking ? "Pause Indian voice" : "Play Indian voice"}>
              {isSpeaking ? <Pause size={17} strokeWidth={2.2} /> : <Play size={17} strokeWidth={2.2} style={{ marginLeft: "2px" }} />}
            </button>
            <div className="audio-info">
              <strong>{isSpeaking ? "Speaking" : "Listen to Explanation"}</strong>
              <small>Neural Audio • {languageByCode(result?.language || "auto").nativeLabel} ({languageByCode(result?.language || "auto").label})</small>
            </div>
          </div>

          <div className="audio-player-controls">
            {isSpeaking && (<div className="mini-audio-waves">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>)}
            <div className="speed-toggle">
              {[1.0, 1.25, 1.5].map((speed) => (<button key={speed} className={`speed-btn ${audioSpeed === speed ? "active" : ""}`} onClick={() => setAudioSpeed(speed)}>
                  {speed}x
                </button>))}
            </div>
          </div>
        </div>

        {/* AI Generated Studio Photo Card */}
        {result?.generatedImage?.dataUrl && (
          <div className="generated-image-card">
            <div className="generated-image-header">
              <div className="generated-image-title-wrap">
                <Wand2 size={15} className="text-[#d35b37]" />
                <span>AI Studio Artwork</span>
                {result.generatedImage.style && (
                  <span className="saved-doc-category-pill">{result.generatedImage.style.replace(/_/g, " ")}</span>
                )}
              </div>
              <span className="generated-provider-pill">{result.generatedImage.provider || "Indica AI Studio"}</span>
            </div>
            <div className="generated-image-frame">
              <img
                src={result.generatedImage.dataUrl}
                alt={result.generatedImage.prompt || result?.query || "Generated artwork"}
                className="generated-image-el"
              />
            </div>
            <div className="generated-image-footer">
              <div className="generated-prompt-meta">
                <strong>{result.generatedImage.width} × {result.generatedImage.height}</strong>
                {result.generatedImage.enhancedPrompt && (
                  <span title={result.generatedImage.enhancedPrompt}>
                    {result.generatedImage.enhancedPrompt}
                  </span>
                )}
              </div>
              <div className="generated-image-actions">
                <button
                  type="button"
                  className="studio-action-btn"
                  onClick={() => void submitSearch(result.generatedImage.prompt || result.query, "generate_image", false, result.language)}
                >
                  <RefreshCw size={13} />
                  <span>Regenerate</span>
                </button>
                <button
                  type="button"
                  className="studio-action-btn primary"
                  onClick={() => downloadImageDataUrl(result.generatedImage.dataUrl, result.generatedImage.prompt || "indica-artwork")}
                >
                  <Download size={13} />
                  <span>Download Image</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Custom Generated Document Banner */}
        {result?.isGeneratedDocument && (
          <div className="doc-export-banner">
            <div className="doc-export-banner-left">
              <div className="doc-export-icon-wrap">
                <FileDown size={18} />
              </div>
              <div>
                <strong>{result.documentTitle || result.query || "Ready-to-Export Document"}</strong>
                <small>Formatted for A4 PDF &amp; Editable Word (.docx) • Supports English &amp; Indic Scripts</small>
              </div>
            </div>
            <div className="doc-export-banner-actions">
              <button
                type="button"
                className="export-pdf-btn"
                onClick={() => void onExportDoc?.("pdf", {
                  title: result.documentTitle || result.query || "Indica Document",
                  subtitle: `Language: ${languageByCode(result.language || "auto").label} • ${new Date().toLocaleDateString()}`,
                  content: result.answer || "",
                  executiveSummary: result.executiveSummary || "",
                  sources: safeSources,
                  category: result.documentCategory || "generated_document",
                })}
              >
                <FileDown size={14} />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                className="export-docx-btn"
                onClick={() => void onExportDoc?.("docx", {
                  title: result.documentTitle || result.query || "Indica Document",
                  subtitle: `Language: ${languageByCode(result.language || "auto").label} • ${new Date().toLocaleDateString()}`,
                  content: result.answer || "",
                  executiveSummary: result.executiveSummary || "",
                  sources: safeSources,
                  category: result.documentCategory || "generated_document",
                })}
              >
                <FileText size={14} />
                <span>Download Word (.docx)</span>
              </button>
            </div>
          </div>
        )}

        {/* Supporting Visual Reference Gallery (Multi-image) */}
        {safeImages.length > 0 && <VisualGallery images={safeImages} query={result?.query || ""}/>}

        {/* Uploaded File / Image Visual Card */}
        {result.attachedFile && (
          <div className="analyzed-attachment-card">
            <div className="analyzed-attachment-header">
              <div className="analyzed-badge-row">
                <span className={`analyzed-badge ${result.documentCategory === "resume_cv" ? "badge-resume" : result.documentCategory === "medical_report" ? "badge-medical" : ""}`}>
                  {result.documentCategory === "resume_cv" ? (
                    <><Briefcase size={14} strokeWidth={1.8} className="doc-type-icon" /> Resume & Career Profile</>
                  ) : result.documentCategory === "medical_report" ? (
                    <><Stethoscope size={14} strokeWidth={1.8} className="doc-type-icon" /> Medical Lab Report</>
                  ) : result.documentCategory === "prescription" ? (
                    <><Pill size={14} strokeWidth={1.8} className="doc-type-icon" /> Prescription Analysis</>
                  ) : result.documentCategory === "invoice_bill" ? (
                    <><Receipt size={14} strokeWidth={1.8} className="doc-type-icon" /> Invoice & Bill Breakdown</>
                  ) : result.documentCategory === "academic_marksheet" ? (
                    <><GraduationCap size={14} strokeWidth={1.8} className="doc-type-icon" /> Academic Marksheet</>
                  ) : result.attachedFile.type.startsWith("image/") ? (
                    <><ImageIcon size={14} strokeWidth={1.8} className="doc-type-icon"/> Uploaded Photo Scan</>
                  ) : (
                    <><FileText size={14} strokeWidth={1.8} className="doc-type-icon"/> Uploaded Document</>
                  )}
                </span>
                <span className="analyzed-filename" title={result.attachedFile.name}>
                  {result.attachedFile.name}
                </span>
              </div>

              {/* Instant Spoken Voice Explanation Playback Button */}
              {result.spokenExplanation && (
                <button
                  type="button"
                  className={`attachment-listen-btn ${isSpeaking ? "playing" : ""}`}
                  onClick={speakAnswer}
                  title={isSpeaking ? "Pause Voice Description" : "Listen to Voice Description of this document"}
                >
                  {isSpeaking ? (
                    <>
                      <Pause size={13} strokeWidth={2} />
                      <span>Speaking Report...</span>
                      <span className="live-audio-mini-pulse" />
                    </>
                  ) : (
                    <>
                      <Volume2 size={13} strokeWidth={2} />
                      <span>Listen to Report</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Image Preview if applicable */}
            {result.attachedFile.data && result.attachedFile.type.startsWith("image/") && (
              <div className="analyzed-image-display">
                <img src={result.attachedFile.data} alt={result.attachedFile.name} />
              </div>
            )}

            {/* Extracted OCR Raw Text Accordion */}
            {result.extractedOcrText && (
              <div className="analyzed-ocr-accordion">
                <button
                  type="button"
                  className="ocr-toggle-btn"
                  onClick={() => setShowOcrText(!showOcrText)}
                  aria-expanded={showOcrText}
                >
                  <div className="ocr-toggle-left">
                    <FileText size={13} />
                    <span>View Extracted OCR Text ({result.extractedOcrText.length} characters)</span>
                  </div>
                  <ChevronDown size={14} className={`ocr-chevron ${showOcrText ? "open" : ""}`} />
                </button>

                {showOcrText && (
                  <div className="ocr-text-drawer">
                    <div className="ocr-drawer-top">
                      <span className="ocr-source-tag">Source: {result.ocrSource || "OCR Engine"}</span>
                      <button
                        type="button"
                        className="ocr-copy-btn"
                        onClick={() => onCopy(result.extractedOcrText)}
                      >
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copied ? "Copied" : "Copy OCR Text"}</span>
                      </button>
                    </div>
                    <pre className="ocr-raw-pre">{result.extractedOcrText}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Structured Domain-Specific Showcase Template (Resume / Health Report / Invoice / Marksheet) */}
        {result?.documentTemplate && (
          <DocumentTemplateShowcase
            template={result.documentTemplate}
            answerText={result.answer || ""}
            languageLabel={languageByCode(result?.language || "auto").label}
            onExportDoc={onExportDoc}
            sources={safeSources}
          />
        )}

        {/* Primary AI Synthesized Answer Card */}
        <article className="answer-card">
          <div className="answer-topline">
            <div className="answer-badge-group">
              <span className="answer-badge">
                <Sparkles size={14}/> Indica Super-Intelligence
              </span>
              <span className="source-counter-pill" style={{ background: "rgba(16, 185, 129, 0.1)", color: "#047857", borderColor: "rgba(16, 185, 129, 0.25)" }}>
                <Languages size={13}/> {languageByCode(result?.language || "auto").nativeLabel} ({languageByCode(result?.language || "auto").label})
              </span>
              <span className="source-counter-pill">
                <Layers size={13}/> {safeSources.length} Verified Sources
              </span>
            </div>
            <span className={`confidence ${safeConfidence}`}>
              <span className="confidence-dot"/> {safeConfidence} confidence
            </span>
          </div>

          {/* Executive Core Solution Highlight */}
          {result?.executiveSummary && (<div className="executive-summary-banner">
              <div className="exec-badge">
                <Zap size={14} className="exec-icon"/>
                <span>Executive Solution</span>
              </div>
              <p className="exec-text">
                <FormattedInline text={result.executiveSummary}/>
              </p>
            </div>)}

          {/* AI Conversational Spoken Voice Explanation */}
          {result?.spokenExplanation && (<div className="voice-explanation-banner">
              <div className="voice-expl-badge">
                <Volume2 size={14} strokeWidth={1.75} className="black-outline-icon"/>
                <span>AI Spoken Explanation • {languageByCode(result?.language || "auto").nativeLabel}</span>
              </div>
              <p className="voice-expl-text">
                <FormattedInline text={result.spokenExplanation}/>
              </p>
            </div>)}

          {/* Super-Intelligence Neural Reasoning Drawer */}
          {(safeReasoningSteps.length > 0 || result?.reasoningSummary) ? (<div className="neural-reasoning-drawer">
              <button type="button" className="neural-reasoning-toggle" onClick={() => setReasoningOpen(!reasoningOpen)}>
                <div className="neural-toggle-left">
                  <div className="neural-icon-wrapper">
                    <Cpu size={15}/>
                  </div>
                  <span className="neural-title">Super-Intelligence Neural Reasoning</span>
                  {safeReasoningSteps.length > 0 && (<span className="neural-steps-count">{safeReasoningSteps.length} Steps</span>)}
                </div>
                <ChevronDown className={`neural-chevron ${reasoningOpen ? "open" : ""}`} size={16}/>
              </button>

              {reasoningOpen && (<div className="neural-reasoning-content">
                  {result?.reasoningSummary && (<div className="neural-summary-note">
                      <strong>Core Deduction:</strong> {result.reasoningSummary}
                    </div>)}
                  {safeReasoningSteps.length > 0 && (<div className="neural-steps-list">
                      {safeReasoningSteps.map((step, sIdx) => (<div key={sIdx} className="neural-step-item">
                          <span className="neural-step-num">{sIdx + 1}</span>
                          <span className="neural-step-text">
                            <FormattedInline text={String(step).replace(/^\d+[\.\)]\s*/, "")}/>
                          </span>
                        </div>))}
                    </div>)}
                </div>)}
            </div>) : null}

          {/* Formatted Humanoid Answer Copy */}
          <FormattedAnswer text={result?.answer || ""}/>

          {/* Inline Translated Block directly beneath answer */}
          <InlineTranslatedBlock
            messageKey={resultTranslateKey}
            originalText={result?.answer || ""}
            entry={translationEntry}
            onRetry={onSelectTranslateLang}
            onDismiss={onDismissTranslation}
            onSpeak={onSpeakTranslated}
            isSpeaking={isSpeaking}
            onCopy={onCopy}
          />

          {/* Inline Citation Pills */}
          {safeSources.length > 0 && (<div className="citation-row">
              <span className="citation-label">Evidence:</span>
              {safeSources.slice(0, 4).map((source, index) => (<a href={source.url} target="_blank" rel="noreferrer" key={source.id || index} className="citation" title={`${source.title} (${source.publisher})`}>
                  [{index + 1}] {source.publisher}
                </a>))}
            </div>)}

          {/* Key Facts / Numerical Takeaways */}
          {safeKeyFacts.length > 0 && (<div className="facts-wrapper">
              <span className="facts-heading">Key Factual Takeaways</span>
              <div className="facts-grid">
                {safeKeyFacts.map((fact, fIdx) => {
                  const factSourceIds = Array.isArray(fact?.sourceIds) ? fact.sourceIds : [];
                  return (<div key={fact?.label || fIdx} className="fact">
                    <span className="fact-label">{fact?.label}</span>
                    <strong className="fact-value">{fact?.value}</strong>
                    <small className="fact-source">
                      {factSourceIds.length
                    ? `Cited from ${factSourceIds
                        .map((id) => safeSources.findIndex((source) => source.id === id) + 1)
                        .filter((index) => index > 0)
                        .map((n) => `[${n}]`)
                        .join(", ")}`
                    : "Verified factual analysis"}
                    </small>
                  </div>);
                })}
              </div>
            </div>)}

          {/* Action Toolbar */}
          <div className="answer-actions">
            <button onClick={speakAnswer} className={`voice-action-btn ${isSpeaking ? "speaking" : ""}`}>
              {isSpeaking ? <Pause size={15} strokeWidth={1.8} /> : <Volume2 size={15} strokeWidth={1.8} className="black-outline-icon"/>}
              <span>{isSpeaking ? "Pause Voice" : "Listen Explanation"}</span>
            </button>

            <button onClick={() => onCopy(result?.answer || "")} className="action-btn">
              {copied ? <Check size={15} strokeWidth={2} color="#167a53"/> : <Copy size={15} strokeWidth={1.8} />}
              <span>{copied ? "Copied!" : "Copy Answer"}</span>
            </button>

            <TranslateDropdownControl
              messageKey={resultTranslateKey}
              text={result?.answer || ""}
              isOpen={openTranslateKey === resultTranslateKey}
              onToggleOpen={onToggleTranslateMenu}
              translationEntry={translationEntry}
              triggerClassName="action-btn"
              iconSize={15}
            />

            {(result?.isGeneratedDocument || result?.mode === "document") && (
              <>
                <button
                  type="button"
                  onClick={() => void onExportDoc?.("pdf", {
                    title: result?.documentTitle || result?.query || "Indica Document",
                    subtitle: `Language: ${languageByCode(result?.language || "auto").label} • ${new Date().toLocaleDateString()}`,
                    content: result?.answer || "",
                    executiveSummary: result?.executiveSummary || "",
                    sources: safeSources,
                    category: result?.documentCategory || "",
                  })}
                  className="action-btn"
                  title="Export formatted A4 PDF"
                >
                  <FileDown size={15} strokeWidth={1.8} />
                  <span>Export PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => void onExportDoc?.("docx", {
                    title: result?.documentTitle || result?.query || "Indica Document",
                    subtitle: `Language: ${languageByCode(result?.language || "auto").label} • ${new Date().toLocaleDateString()}`,
                    content: result?.answer || "",
                    executiveSummary: result?.executiveSummary || "",
                    sources: safeSources,
                    category: result?.documentCategory || "",
                  })}
                  className="action-btn"
                  title="Export editable Word (.docx) document"
                >
                  <FileText size={15} strokeWidth={1.8} />
                  <span>Word (.docx)</span>
                </button>
              </>
            )}

            <button onClick={() => setWhyOpen(!whyOpen)} className="action-btn">
              <CircleHelp size={15} strokeWidth={1.8} />
              <span>Why this answer?</span>
            </button>

            {exportToast && (
              <span className="export-toast-pill">{exportToast}</span>
            )}
          </div>

          {whyOpen && (<div className="why-answer">
              <ShieldCheck size={17}/>
              <div>
                <strong>Evidence Synthesis Method</strong>
                <p>{safeWhy}</p>
              </div>
            </div>)}
        </article>

        {/* Web Sources List */}
        <section className="web-results">
          <div className="results-heading">
            <div>
              <span className="section-overline">Grounding Evidence</span>
              <h2>Sources & References ({safeSources.length})</h2>
            </div>
            <button onClick={() => setSourceOpen(!sourceOpen)}>
              {sourceOpen ? "Collapse sources" : "Expand sources"}{" "}
              <ChevronDown className={sourceOpen ? "chevron-up" : ""} size={16}/>
            </button>
          </div>

          {sourceOpen && (<div className="web-result-list">
              {safeSources.map((source, index) => (<a href={source.url} target="_blank" rel="noreferrer" className="web-result" key={source.id || index}>
                  <div className="source-index">{index + 1}</div>
                  <div className="source-content-block">
                    <div className="source-meta-row">
                      <span className="domain">{source.publisher}</span>
                      <span className={`reliability ${source.reliability || "verified"}`}>{source.reliability || "verified"}</span>
                      {source.publishedAt && <span className="source-date">{source.publishedAt}</span>}
                    </div>
                    <h3>
                      {source.title} <ExternalLink size={13}/>
                    </h3>
                    <p>{source.snippet}</p>
                  </div>
                </a>))}
            </div>)}
        </section>
      </div>

      {/* Right Sidebar: Evidence Status & Related Inquiries */}
      <aside className="results-side">
        <div className="evidence-card">
          <div className="evidence-heading">
            <ShieldCheck size={17}/>
            <span>Retrieval Diagnostics</span>
          </div>
          <strong>{result?.usedLiveSources ? "Multi-Engine Live Crawl" : "Indic Base Synthesis"}</strong>
          <p>
            {result?.usedLiveSources
            ? "Live evidence gathered from real-time web crawlers (Tavily, Wikipedia, Regional directories) and grounded with Groq."
            : "Synthesized using verified multilingual Indian knowledge models."}
          </p>
          <div className="evidence-stat-row">
            <span className="source-count">{safeSources.length} sources analyzed</span>
            <span className="latency-count">~1.2s synthesis</span>
          </div>
        </div>

        {safeRelated.length > 0 && (<div className="related-card">
          <span className="section-overline">Next Steps</span>
          <h2>Related Inquiries</h2>
          <div className="related-list">
            {safeRelated.map((question) => (<button key={question} onClick={() => void submitSearch(question)} className="related-btn">
                <span>{question}</span>
                <ChevronRight size={14} className="related-chevron"/>
              </button>))}
          </div>
        </div>)}
      </aside>
    </section>);
});
