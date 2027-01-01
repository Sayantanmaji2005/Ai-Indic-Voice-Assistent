"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Mic,
  Pause,
  Play,
  Plus,
  Minus,
  ShieldCheck,
  Zap,
  Globe2,
  FileText,
  Cpu,
  Layers,
  Workflow,
  Code2,
  Download,
  Monitor,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { IndicaArcCarousel } from "@/components/indica-arc-carousel";

// Precomputed Full-Sphere Particle Field with charcoal and warm color accents (ZERO lines)
const HERO_AI_HEART_PARTICLES = (() => {
  const pts = [];
  let seed = 133791;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // 1. Complete Spherical Shell (~1,320 particles)
  const shellCount = 1320;
  for (let i = 0; i < shellCount; i++) {
    const y = 1 - (i / (shellCount - 1)) * 2;
    const rBase = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i + (rand() - 0.5) * 0.14;
    const radialDepth = 0.88 + rand() * 0.14;

    pts.push({
      x: Math.cos(theta) * rBase * radialDepth,
      y: y * radialDepth,
      z: Math.sin(theta) * rBase * radialDepth,
      lat: Math.asin(Math.max(-1, Math.min(1, y))),
      lon: theta % (Math.PI * 2),
      phase: rand() * Math.PI * 2,
      size: 1.85 + rand() * 1.4,
      accent: rand() < 0.09 ? (rand() < 0.62 ? "amber" : "warm") : null,
      isDense: false,
      isFlow: false,
    });
  }

  // 2. Asymmetric Dense Crescent Cluster (~1,100 particles)
  const denseCount = 1100;
  for (let i = 0; i < denseCount; i++) {
    const angleBias = (rand() + rand() - 1) * 1.25;
    const theta = angleBias + (rand() - 0.5) * 0.5;
    const yRaw = (rand() + rand() - 1) * 0.94;
    const phi = Math.asin(Math.max(-1, Math.min(1, yRaw)));
    const cosPhi = Math.cos(phi);
    const radialShell = 0.72 + Math.pow(rand(), 0.65) * 0.3;

    pts.push({
      x: Math.cos(theta) * cosPhi * radialShell,
      y: Math.sin(phi) * radialShell,
      z: Math.sin(theta) * cosPhi * radialShell,
      lat: phi,
      lon: theta,
      phase: rand() * Math.PI * 2,
      size: 2.1 + rand() * 1.75,
      accent: rand() < 0.09 ? (rand() < 0.62 ? "amber" : "warm") : null,
      isDense: true,
      isFlow: false,
    });
  }

  // 3. Outward-Flowing & Returning Rim Particles (~430 particles)
  const flowCount = 430;
  for (let j = 0; j < flowCount; j++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.asin(Math.max(-1, Math.min(1, (rand() - 0.5) * 1.96)));
    const cosPhi = Math.cos(phi);
    pts.push({
      x: Math.cos(theta) * cosPhi,
      y: Math.sin(phi),
      z: Math.sin(theta) * cosPhi,
      lat: phi,
      lon: theta,
      phase: rand() * Math.PI * 2,
      size: 1.65 + rand() * 1.35,
      accent: rand() < 0.09 ? (rand() < 0.62 ? "amber" : "warm") : null,
      isDense: false,
      isFlow: true,
    });
  }

  return pts;
})();

// Independent voice-energy motes use varied routes, speeds, and lifetimes.
const HERO_VOICE_ENERGY_PARTICLES = (() => {
  let seed = 918273;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  return Array.from({ length: 28 }, () => ({
    startX: 0.04 + rand() * 0.92,
    startY: 0.76 + rand() * 0.46,
    startDriftX: (rand() - 0.5) * 0.48,
    endAngle: Math.PI * (0.12 + rand() * 0.78),
    endRadius: 0.76 + rand() * 0.22,
    endDriftX: (rand() - 0.5) * 0.9,
    endDriftY: rand() * 0.48,
    phase: rand(),
    speed: 0.075 + rand() * 0.055,
    size: 1.1 + rand() * 1.5,
    alpha: 0.24 + rand() * 0.38,
    warm: rand() > 0.36,
  }));
})();

function createHeroParticleSprite(rgbStr) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 24;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(12, 12, 1, 12, 12, 11);
  grad.addColorStop(0, `rgba(${rgbStr}, 1)`);
  grad.addColorStop(0.55, `rgba(${rgbStr}, 0.85)`);
  grad.addColorStop(1, `rgba(${rgbStr}, 0)`);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(12, 12, 11, 0, Math.PI * 2);
  g.fill();
  return c;
}

function HeroAcousticHorizonCanvas() {
  const canvasRef = useRef(null);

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

    // Charcoal particle sprites, warm particle accents, and luminous outer-flow sprites
    const jetBlackSprite = createHeroParticleSprite("8, 10, 14");
    const softBlackSprite = createHeroParticleSprite("38, 44, 54");
    const electrodeWarmSprite = createHeroParticleSprite("211, 91, 55");
    const electrodeAmberSprite = createHeroParticleSprite("245, 158, 11");

    // Preallocated zero-GC per-particle spring displacement buffers for interactive cursor parting
    const count = HERO_AI_HEART_PARTICLES.length;
    const dispX = new Float32Array(count);
    const dispY = new Float32Array(count);
    const velX = new Float32Array(count);
    const velY = new Float32Array(count);

    // Interactive cursor tracking on the hero section container
    const pointer = { x: -9999, y: -9999, active: false, strength: 0 };
    const parentEl = canvas.parentElement;

    const updatePointer = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.active = true;
    };

    const handlePointerMove = (e) => {
      updatePointer(e.clientX, e.clientY);
    };
    const handlePointerLeave = () => {
      pointer.active = false;
    };
    const handleTouchMove = (e) => {
      const touch = e.touches?.[0];
      if (touch) updatePointer(touch.clientX, touch.clientY);
    };
    const handleTouchEnd = () => {
      pointer.active = false;
    };

    if (parentEl) {
      parentEl.addEventListener("pointermove", handlePointerMove, { passive: true });
      parentEl.addEventListener("pointerleave", handlePointerLeave, { passive: true });
      parentEl.addEventListener("touchmove", handleTouchMove, { passive: true });
      parentEl.addEventListener("touchend", handleTouchEnd, { passive: true });
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, rect.width);
      height = Math.max(320, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener("resize", resize, { passive: true });

    let prevTime = performance.now();
    let rotY = -0.35;
    let mouseOrbitX = 0;
    let mouseOrbitY = 0;
    const startTime = performance.now();

    const drawFrame = (now) => {
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      ctx.clearRect(0, 0, width, height);

      const isDesktop = width > 768;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const scrollFactor = prefersReducedMotion ? 0 : Math.max(0, Math.min(1, scrollY / Math.max(360, height * 0.85)));

      // Smoothly ramp cursor interaction intensity & 3D orbit angle
      const targetPtrStrength = pointer.active ? 1 : 0;
      pointer.strength += (targetPtrStrength - pointer.strength) * (1 - Math.exp(-dt * 10));
      const targetOrbitY = pointer.active ? ((pointer.x / Math.max(1, width)) - 0.5) * 0.42 : 0;
      const targetOrbitX = pointer.active ? ((pointer.y / Math.max(1, height)) - 0.5) * -0.32 : 0;
      mouseOrbitY += (targetOrbitY - mouseOrbitY) * (1 - Math.exp(-dt * 6));
      mouseOrbitX += (targetOrbitX - mouseOrbitX) * (1 - Math.exp(-dt * 6));

      // 1. Soft atmospheric Google / ChatGPT light mesh gradients (cleanly right-aligned so letters never clip)
      const baseR = isDesktop
        ? Math.max(122, Math.min(176, Math.min(width * 0.145, height * 0.285)))
        : Math.max(62, Math.min(82, width * 0.185));

      const cx = isDesktop
        ? Math.min(width - baseR - 36, Math.max(width * 0.785, width * 0.72 + baseR * 0.35)) + Math.sin(t * 0.26) * 5 + mouseOrbitY * 14
        : width * 0.5 + Math.sin(t * 0.26) * 4;
      const cy = height * (isDesktop ? 0.47 : 0.705) + Math.cos(t * 0.22) * 5 - scrollFactor * 26 - mouseOrbitX * 12;

      const glowRadius = Math.max(width, height) * (isDesktop ? 0.38 : 0.48);
      const bloom1 = ctx.createRadialGradient(cx, cy, glowRadius * 0.06, cx, cy, glowRadius);
      bloom1.addColorStop(0, "rgba(211, 91, 55, 0.13)");
      bloom1.addColorStop(0.45, "rgba(245, 212, 168, 0.16)");
      bloom1.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = bloom1;
      ctx.fillRect(0, 0, width, height);

      const driftX2 = width * (0.2 + Math.cos(t * 0.18) * 0.03);
      const driftY2 = height * (0.56 + Math.sin(t * 0.22) * 0.03);
      const r2 = Math.max(width, height) * 0.42;
      const bloom2 = ctx.createRadialGradient(driftX2, driftY2, r2 * 0.05, driftX2, driftY2, r2);
      bloom2.addColorStop(0, "rgba(190, 224, 232, 0.24)");
      bloom2.addColorStop(0.5, "rgba(224, 240, 244, 0.12)");
      bloom2.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = bloom2;
      ctx.fillRect(0, 0, width, height);

      // 2. SMOOTH FLUID RHYTHM + 3D Scroll Expansion Warp & Pointer Orbit
      const rhythm = 0.5 + 0.5 * Math.sin(t * 1.75);
      const subWave = 0.5 + 0.5 * Math.cos(t * 3.1 + 0.5);
      const sphereR = baseR * (0.93 + rhythm * 0.11 + subWave * 0.03 + scrollFactor * 0.22);

      rotY += dt * (0.34 + scrollFactor * 1.15);
      const rotX = 0.24 + Math.sin(t * 0.48) * 0.16 + mouseOrbitX + scrollFactor * 0.32;
      const cosY = Math.cos(rotY + mouseOrbitY);
      const sinY = Math.sin(rotY + mouseOrbitY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const fov = sphereR * 3.2;

      // Cursor interaction field physics constants (particles shift smoothly aside around cursor)
      const repelRadius = Math.max(88, Math.min(144, baseR * 0.92));
      const repelRadiusSq = repelRadius * repelRadius;
      const repelStrength = 5600;
      const springK = 40;
      const damping = Math.exp(-dt * 8.2);

      // Individual voice motes drift in from across the waveform and dissolve into the orb.
      if (electrodeWarmSprite && electrodeAmberSprite) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < HERO_VOICE_ENERGY_PARTICLES.length; i++) {
          const mote = HERO_VOICE_ENERGY_PARTICLES[i];
          const progress = (t * mote.speed + mote.phase) % 1;
          const eased = progress * progress * (3 - 2 * progress);
          const startX = mote.startX * width;
          const startY = mote.startY * height;
          const endX = cx + Math.cos(mote.endAngle) * sphereR * mote.endRadius;
          const endY = cy + Math.sin(mote.endAngle) * sphereR * mote.endRadius;
          const travel = Math.max(30, startY - endY);
          const controlX1 = startX + mote.startDriftX * width;
          const controlY1 = startY - travel * (0.28 + mote.phase * 0.24);
          const controlX2 = endX + mote.endDriftX * sphereR;
          const controlY2 = endY + travel * mote.endDriftY;
          const inverse = 1 - eased;
          const px = inverse * inverse * inverse * startX
            + 3 * inverse * inverse * eased * controlX1
            + 3 * inverse * eased * eased * controlX2
            + eased * eased * eased * endX;
          const py = inverse * inverse * inverse * startY
            + 3 * inverse * inverse * eased * controlY1
            + 3 * inverse * eased * eased * controlY2
            + eased * eased * eased * endY;
          const fadeIn = Math.min(1, progress * 3.2);
          const dissolve = Math.min(1, (1 - progress) * 4.2);
          const alpha = Math.max(0, Math.min(fadeIn, dissolve)) * mote.alpha;
          const moteSize = mote.size * (isDesktop ? 1 : 0.84);
          const sprite = mote.warm ? electrodeWarmSprite : electrodeAmberSprite;

          ctx.globalAlpha = alpha;
          ctx.drawImage(sprite, px - moteSize * 1.5, py - moteSize * 1.5, moteSize * 3, moteSize * 3);
        }
        ctx.restore();
      }

      if (jetBlackSprite && softBlackSprite) {
        ctx.save();
        for (let i = 0; i < count; i++) {
          const p = HERO_AI_HEART_PARTICLES[i];

          // Smooth organic 3D wave rhythm across full sphere
          const swirlWave = Math.sin(p.lat * 4.5 + p.lon * 2.6 - t * 2.5 + p.phase * 0.3);
          const flowY = Math.cos(p.lon * 2.0 - t * 1.7 + p.phase) * 0.022;

          // Out-and-back breathing flow: particles drift smoothly outside rim (1.0 -> 1.38) then return inside (0.86)
          let radialFactor = 1.0;
          let flowDrift = 0;
          let flowVisibility = 1.0;
          if (p.isFlow) {
            const outCycle = Math.pow(0.5 + 0.5 * Math.sin(t * 1.35 + p.phase + p.lon * 1.3), 1.5);
            radialFactor = 0.86 + outCycle * 0.52; // smoothly goes outside circle and back in
            flowDrift = outCycle * 0.18;
            flowVisibility = 0.35 + (1 - Math.abs(outCycle - 0.45)) * 0.55;
          } else {
            const asymBoost = p.isDense ? 0.045 * rhythm : 0.025 * rhythm;
            radialFactor = 1 + swirlWave * (0.042 + rhythm * 0.032) + asymBoost;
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

          // Interactive spring physics: particles inside cursor move aside smoothly, outside keep flowing!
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
          const rimFactor = Math.max(0, 1 - Math.abs(rz2) * 1.1) * 0.26;
          const denseBoost = p.isDense ? 0.16 : 0.02;
          let alpha = 0.22 + depthNorm * 0.52 + rimFactor + denseBoost + rhythm * 0.08;
          if (p.isFlow) alpha *= flowVisibility;
          if (!isDesktop) alpha *= 0.86;
          alpha = Math.max(0.14, Math.min(0.95, alpha));

          const sz = Math.max(1.5, p.size * persp * (0.78 + rhythm * 0.14 + (p.isDense ? 0.08 : 0)));
          const sprite = p.accent === "amber"
            ? electrodeAmberSprite
            : p.accent === "warm"
              ? electrodeWarmSprite
              : depthNorm < 0.34 && !p.isDense
                ? softBlackSprite
                : jetBlackSprite;

          ctx.globalAlpha = p.accent ? Math.min(0.94, alpha + 0.12) : alpha;
          ctx.drawImage(sprite, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
        }
        ctx.restore();
      }

      // 3. Flowing Outer Electrode Streams gliding smoothly just outside the particle circle
      if (jetBlackSprite && electrodeWarmSprite && electrodeAmberSprite) {
        const electrodeStreams = [
          { rScale: 1.14, tiltX: 0.78, tiltZ: 0.32, speed: 1.55, phase: 0.0, warm: true },
          { rScale: 1.19, tiltX: -0.62, tiltZ: 0.88, speed: -1.32, phase: 1.4, warm: false },
          { rScale: 1.24, tiltX: 0.38, tiltZ: -0.95, speed: 1.18, phase: 2.7, warm: true },
          { rScale: 1.29, tiltX: -0.92, tiltZ: -0.45, speed: -1.05, phase: 4.1, warm: false },
          { rScale: 1.21, tiltX: 1.12, tiltZ: 0.65, speed: 1.42, phase: 5.2, warm: true },
          { rScale: 1.34, tiltX: -0.28, tiltZ: 1.18, speed: -0.94, phase: 3.3, warm: false },
        ];
        const tailSteps = 15;
        ctx.save();
        for (let eIdx = 0; eIdx < electrodeStreams.length; eIdx++) {
          const el = electrodeStreams[eIdx];
          const orbR = sphereR * el.rScale;
          const cTX = Math.cos(el.tiltX + Math.sin(t * 0.45 + eIdx) * 0.08);
          const sTX = Math.sin(el.tiltX + Math.sin(t * 0.45 + eIdx) * 0.08);
          const cTZ = Math.cos(el.tiltZ);
          const sTZ = Math.sin(el.tiltZ);
          const headAng = t * el.speed + el.phase;
          const dirSign = el.speed >= 0 ? -1 : 1;

          for (let stepIdx = tailSteps; stepIdx >= 0; stepIdx--) {
            const trailNorm = stepIdx / tailSteps; // 1 = tail end, 0 = bright head
            const ang = headAng + dirSign * trailNorm * 0.78;
            const waveOffset = 1 + Math.sin(ang * 3 + t * 2.4) * 0.035;

            const x0 = Math.cos(ang) * waveOffset;
            const z0 = Math.sin(ang) * waveOffset;
            const y1 = -z0 * sTX;
            const z1 = z0 * cTX;
            const x2 = x0 * cTZ - y1 * sTZ;
            const y2 = x0 * sTZ + y1 * cTZ;

            const rx1 = x2 * cosY - z1 * sinY;
            const rz1 = x2 * sinY + z1 * cosY;
            const persp = fov / Math.max(40, fov - rz1 * orbR);
            let ex = cx + rx1 * orbR * persp;
            let ey = cy + y2 * orbR * persp;

            // Gentle cursor avoidance on flowing electrodes too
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
            const headAlpha = (1 - trailNorm) * (1 - trailNorm * 0.55) * depthAlpha * (isDesktop ? 0.92 : 0.78);
            const dotSz = isHead
              ? (el.warm ? 7.2 : 6.0) * persp
              : Math.max(1.2, (1 - trailNorm * 0.75) * (el.warm ? 3.8 : 3.0) * persp);

            const sprite = isHead
              ? (el.warm ? electrodeAmberSprite : jetBlackSprite)
              : (el.warm ? electrodeWarmSprite : softBlackSprite);

            ctx.globalAlpha = Math.max(0.05, Math.min(0.95, headAlpha));
            ctx.drawImage(sprite, ex - dotSz * 0.5, ey - dotSz * 0.5, dotSz, dotSz);

            if (isHead && el.warm) {
              ctx.globalAlpha = 0.85 * depthAlpha;
              const coreSz = 3.2 * persp;
              ctx.drawImage(electrodeWarmSprite, ex - coreSz * 0.5, ey - coreSz * 0.5, coreSz, coreSz);
            }
          }
        }
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", resize);
      if (parentEl) {
        parentEl.removeEventListener("pointermove", handlePointerMove);
        parentEl.removeEventListener("pointerleave", handlePointerLeave);
        parentEl.removeEventListener("touchmove", handleTouchMove);
        parentEl.removeEventListener("touchend", handleTouchEnd);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-acoustic-canvas" aria-hidden="true" />;
}

const SAMPLE_PROMPTS = [
  {
    text: "Plan my day around the weather and meetings.",
    lang: "en",
    label: "English",
    region: "Pan-India / Global",
    audioResponse:
      "Good morning! Expect clear skies with a pleasant 24 degrees in Delhi-NCR. I have spaced your afternoon meetings so you can take a walk.",
    category: "Daily Productivity",
  },
  {
    text: "आज सोने का भाव और बाजार की स्थिति क्या है?",
    lang: "hi",
    label: "हिन्दी",
    region: "North & Central India",
    audioResponse:
      "आज 24 कैरेट सोने का भाव लगभग 76 हजार 450 रुपये प्रति 10 ग्राम पर स्थिर बना हुआ है। शेयर बाजार आज 320 अंक ऊपर कारोबार कर रहा है।",
    category: "Financial Markets",
  },
  {
    text: "কলকাতার বর্তমান প্রধান খবর এবং আবহাওয়া বলো।",
    lang: "bn",
    label: "বাংলা",
    region: "West Bengal & Tripura",
    audioResponse:
      "কলকাতায় আজ আংশিক মেঘলা আকাশ। সর্বোচ্চ তাপমাত্রা থাকবে প্রায় 31 ডিগ্রি সেলসিয়াস। ভিক্টোরিয়া ও পার্ক স্ট্রিটে হালকা ট্রাফিক রয়েছে।",
    category: "City & News",
  },
  {
    text: "இன்றைய வானிலை மற்றும் முக்கிய செய்திகள் என்ன?",
    lang: "ta",
    label: "தமிழ்",
    region: "Tamil Nadu",
    audioResponse:
      "சென்னையில் இன்று லேசான மழைக்கு வாய்ப்புள்ளது. வெப்பநிலை 30 டிகிரியாக இருக்கும். மெட்ரோ பணிகள் காரணமாக அண்ணா சாலையில் மாற்றம் உள்ளது.",
    category: "Real-time Digest",
  },
  {
    text: "హైదరాబాద్‌లో ఈరోజు తాజా వాతావరణం ఎలా ఉంది?",
    lang: "te",
    label: "తెలుగు",
    region: "Telangana & AP",
    audioResponse:
      "హైదరాబాద్‌లో నేడు వాతావరణం ఆహ్లాదకరంగా ఉంటుంది. హైటెక్ సిటీ మరియు గచ్చిబౌలి మార్గంలో సాయంత్రం వేళల్లో సాధారణ ట్రాఫిక్ ఉండే అవకాశం ఉంది.",
    category: "Commute & Transit",
  },
  {
    text: "मुंबईतील आजचे हवामान आणि लोकल ट्रेनचे अपडेट काय आहे?",
    lang: "mr",
    label: "मराठी",
    region: "Maharashtra",
    audioResponse:
      "मुंबईत आज हवामान उष्ण व दमट राहील. वेस्टर्न आणि सेंट्रल लोकल सेवा सर्वसाधारण वेळापत्रकानुसार सुरळीत सुरू आहेत.",
    category: "Metropolitan Life",
  },
];

const DIGITAL_WORKERS = [
  {
    id: "aarav",
    name: "Aarav",
    role: "Hindi & North Regional Specialist",
    tag: "Colloquial Dialects",
    accent: "Awadhi, Bhojpuri & Hinglish",
    speed: "170ms",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    bio: "Understands authentic northern colloquial phrasing, code-switching, and regional idioms with zero transliteration lag.",
    sampleQuery: "आज 24 कैरेट सोने का भाव और बाजार की स्थिति क्या है?",
    lang: "hi",
  },
  {
    id: "ananya",
    name: "Ananya",
    role: "Bengali & Multimodal Medical Lead",
    tag: "Clinical & OCR",
    accent: "Kolkata & Eastern Dialects",
    speed: "165ms",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
    bio: "Specializes in patient prescriptions, lab reports, and complex documents, explaining every detail with human empathy.",
    sampleQuery: "কলকাতার বর্তমান প্রধান খবর এবং আবহাওয়া বলো।",
    lang: "bn",
  },
  {
    id: "kavitha",
    name: "Kavitha",
    role: "Tamil & Enterprise Operations",
    tag: "Corporate & Law",
    accent: "Pure Dravidian Phonetics",
    speed: "185ms",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    bio: "Trained on high-speed enterprise turn-taking, regulatory synthesis, and natural Tamil phonetics without accent distortion.",
    sampleQuery: "இன்றைய வானிலை மற்றும் முக்கிய செய்திகள் என்ன?",
    lang: "ta",
  },
  {
    id: "dev",
    name: "Dev",
    role: "Gujarati & Market Operations",
    tag: "Commerce & Trade",
    accent: "Western Indic Business",
    speed: "175ms",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    bio: "Automates real-time commodity monitoring, bilingual trade correspondence, and voice-to-spreadsheet pipelines.",
    sampleQuery: "Plan my day around the weather and meetings.",
    lang: "en",
  },
];

const METRICS_LIST = [
  { value: "13+", label: "Scheduled Indian Languages", hint: "Native accents, zero transliteration lag" },
  { value: "< 180ms", label: "Streaming Audio Latency", hint: "Faster than human conversational turn-taking" },
  { value: "100%", label: "Private Ephemeral RAM", hint: "Zero voice retention or public model training" },
  { value: "99.4%", label: "Hinglish & Dialect Accuracy", hint: "Trained on authentic colloquial speech" },
];

const INDIC_LANGUAGES_MATRIX = [
  {
    code: "hi",
    name: "Hindi",
    native: "हिन्दी",
    dialects: "Awadhi, Bhojpuri, Khari Boli, Delhi Hinglish",
    speed: "165ms",
    sampleQuery: "आज 24 कैरेट सोने का भाव और बाजार की स्थिति क्या है?",
  },
  {
    code: "bn",
    name: "Bengali",
    native: "বাংলা",
    dialects: "Kolkata, Rarh, Bangali, Varendra, Sylheti",
    speed: "160ms",
    sampleQuery: "কলকাতার বর্তমান প্রধান খবর এবং আবহাওয়া বলো।",
  },
  {
    code: "ta",
    name: "Tamil",
    native: "தமிழ்",
    dialects: "Chennai, Madurai, Kongu, Tirunelveli, Tanglish",
    speed: "175ms",
    sampleQuery: "இன்றைய வானிலை மற்றும் முக்கிய செய்திகள் என்ன?",
  },
  {
    code: "te",
    name: "Telugu",
    native: "తెలుగు",
    dialects: "Telangana, Coastal Andhra, Rayalaseema",
    speed: "170ms",
    sampleQuery: "హైదరాబాద్‌లో ఈరోజు తాజా వాతావరణం ఎలా ఉంది?",
  },
  {
    code: "mr",
    name: "Marathi",
    native: "मराठी",
    dialects: "Puneri, Varhadi, Malvani, Kolhapuri, Ahirani",
    speed: "172ms",
    sampleQuery: "मुंबईतील आजचे हवामान आणि लोकल ट्रेनचे अपडेट काय आहे?",
  },
  {
    code: "gu",
    name: "Gujarati",
    native: "ગુજરાતી",
    dialects: "Kathiyawadi, Surati, Charotari, Amdavad",
    speed: "168ms",
    sampleQuery: "અમદાવાદમાં આજના સોનાના ભાવ અને હવામાન જણાવો.",
  },
  {
    code: "kn",
    name: "Kannada",
    native: "ಕನ್ನಡ",
    dialects: "Old Mysuru, Karavali (Mangalore), North Karnataka",
    speed: "178ms",
    sampleQuery: "ಬೆಂಗಳೂರಿನಲ್ಲಿ ಇಂದಿನ ಹವಾಮಾನ ಮತ್ತು ಸಂಚಾರ ಮಾಹಿತಿ ನೀಡಿ.",
  },
  {
    code: "ml",
    name: "Malayalam",
    native: "മലയാളം",
    dialects: "Malabar, Travancore, Central Kochi",
    speed: "180ms",
    sampleQuery: "കൊച്ചിയിലെ ഇന്നത്തെ കാലാവസ്ഥയും പ്രധാന വാർത്തകളും പറയൂ.",
  },
  {
    code: "pa",
    name: "Punjabi",
    native: "ਪੰਜਾਬੀ",
    dialects: "Majhi, Doabi, Malwai, Powadhi",
    speed: "165ms",
    sampleQuery: "ਅੱਜ ਦੇ ਮੰਡੀ ਭਾਅ ਅਤੇ ਮੌਸਮ ਦੀ ਜਾਣਕਾਰੀ ਦਿਓ।",
  },
  {
    code: "or",
    name: "Odia",
    native: "ଓଡ଼ିଆ",
    dialects: "Mughalbandi (Coastal), Sambalpuri, Baleswari",
    speed: "174ms",
    sampleQuery: "ଭୁବନେଶ୍ୱରର ଆଜିର ପାଣିପାଗ ଏବଂ ଖବର କୁହନ୍ତୁ।",
  },
  {
    code: "as",
    name: "Assamese",
    native: "অসমীয়া",
    dialects: "Kamrupi, Goalpariya, Eastern Standard",
    speed: "182ms",
    sampleQuery: "গুৱাহাটীৰ আজিৰ বতৰ আৰু শেহতীয়া বাতৰি জনাওক।",
  },
  {
    code: "ur",
    name: "Urdu",
    native: "اردو",
    dialects: "Deccani, Lucknowi, Hyderabadi, Delhi",
    speed: "170ms",
    sampleQuery: "آج کے موسم اور تازہ ترین خبروں کی تفصیل بتائیں۔",
  },
  {
    code: "en",
    name: "Indian English",
    native: "English (IN)",
    dialects: "Pan-India Corporate, Tech, Colloquial Accent",
    speed: "155ms",
    sampleQuery: "Plan my day around the weather and meetings.",
  },
];

const INDIC_SOLUTIONS = [
  {
    sector: "Healthcare & Telemedicine",
    title: "Clinical Document Vision & Native Patient Explanations",
    body: "Patients can photograph doctor prescriptions, ultrasound notes, and blood panels. Indica extracts medical tables with 99.8% precision and explains treatment schedules warmly in the patient's mother tongue.",
    badge: "99.8% Clinical Term Accuracy",
  },
  {
    sector: "Agritech & APMC Mandi Commerce",
    title: "Live Commodity Prices, Weather & Crop Health Advisory",
    body: "Farmers interact entirely hands-free to query live APMC market rates across 7,000+ mandis, localized monsoon radar predictions, and voice-guided crop pest identification.",
    badge: "400+ Commodities Covered",
  },
  {
    sector: "Fintech, Banking & Vernacular KYC",
    title: "Conversational UPI Assistance & Guided Financial Walkthroughs",
    body: "Replaces intimidating banking forms with spoken guidance. Guides rural citizens through loan applications, explains insurance terms clearly, and issues real-time fraud alerts.",
    badge: "Sub-200ms Turnaround",
  },
  {
    sector: "Public Governance & Citizen Schemes",
    title: "Instant Clarity on Ayushman Bharat, PM-Kisan & Welfare",
    body: "Transforms dense government gazettes and bureaucratic guidelines into crystal-clear conversational voice answers without legal jargon or confusing portal navigation.",
    badge: "100% Vernacular Accessibility",
  },
];

const COMPARISON_ROWS = [
  {
    feature: "Linguistic Depth & Dialects",
    generic: "1-2 standard bookish accents, robotic cadence, fails on regional idioms.",
    indica: "13+ native scheduled languages, 100+ regional dialects, authentic human warmth.",
  },
  {
    feature: "Code-Switching (Hinglish/Tanglish)",
    generic: "Frequent 'I didn't understand' dropouts when English and Indian grammar mix.",
    indica: "Dual-Token Semantic Fusion with 99.4% intent comprehension on mixed phrases.",
  },
  {
    feature: "Conversational Turnaround Latency",
    generic: "1,200ms – 2,500ms noticeable pause before audio response starts.",
    indica: "< 180ms streaming time-to-first-audio — faster than human conversational cadence.",
  },
  {
    feature: "Multimodal Document & Medical OCR",
    generic: "Text-only query processing; cannot read prescriptions or financial bills.",
    indica: "100% offline vision scanner for handwritten prescriptions, invoices & reports.",
  },
  {
    feature: "Live Multi-Engine Grounding",
    generic: "Static training data cutoffs or sponsored search results.",
    indica: "Real-time web evidence, cricket scores, and APMC mandi rates with citation trails.",
  },
  {
    feature: "Data Privacy & Voice Sovereignty",
    generic: "Audio stored on cloud servers for model training and human contractor review.",
    indica: "100% Ephemeral RAM buffers — zero voice retention or public model training.",
  },
];

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: "RAM-Only Ephemeral Processing",
    desc: "Voice audio packets are processed in temporary encrypted RAM enclaves and purged immediately after synthesis. Raw audio is never written to disk.",
  },
  {
    icon: Cpu,
    title: "Zero Model Training on Voice",
    desc: "Your conversations, uploaded medical reports, and private prompts belong to you. We strictly prohibit training public foundation models on user interactions.",
  },
  {
    icon: Globe2,
    title: "DPDP Act 2023 Aligned",
    desc: "Built in strict alignment with India's Digital Personal Data Protection Act 2023, ISO-27001, and enterprise bank-grade encryption standards.",
  },
];

const CODE_EXAMPLES = {
  javascript: `// Call Indica's Next.js Live Voice Chat API from the browser
const response = await fetch("/api/live-chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "आज शाम के 5 बजे मीटिंग की याद दिलाना",
    language: "hi-IN",
    history: []
  }),
});

const { answer, language } = await response.json();
console.log("Indica replied:", answer, language);`,
  node: `// Server-side grounded search + document/Indic synthesis
const res = await fetch("https://your-domain.com/api/search", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: "আজকের আবহাওয়া ও সংবাদ সংক্ষেপ",
    language: "bn-IN",
    mode: "ai"
  }),
});

const data = await res.json();
console.log(data.answer, data.sources);`,
  curl: `curl -X POST https://your-domain.com/api/tts \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "வணக்கம்! இன்று உங்களுக்கு எப்படி உதவலாம்?",
    "language": "ta-IN"
  }'`,
};

const FAQS = [
  {
    question: "How does Indica understand Hinglish and mixed-language sentences?",
    answer:
      "Indica uses proprietary dual-token acoustic and semantic decoders trained specifically on multilingual Indic speech. When you blend English technical words with Hindi or Bengali grammar ('Meeting schedule kar do for tomorrow morning'), Indica understands the semantic intent without getting confused by code-switching.",
  },
  {
    question: "How does the Multimodal OCR & Document Scanner work?",
    answer:
      "You can upload or photograph medical lab reports, doctor prescriptions, invoices, or resumes. Indica uses high-precision local OCR and multimodal neural reasoning to extract tables and metrics, detect the document type, and explain everything warmly in your native language via voice.",
  },
  {
    question: "Do I need to pay or enter credit card details to use Indica?",
    answer:
      "Indica provides enterprise single sign-on via Google OAuth 2.0 without entering passwords or credit cards. Sign in to synchronize your multilingual voice history, custom prompts, and workspaces across devices securely.",
  },
  {
    question: "Is my voice or uploaded medical data stored on company servers?",
    answer:
      "Privacy is our founding principle. Real-time audio streams and uploaded documents are processed in temporary encrypted RAM buffers and wiped immediately after transcription and analysis. We do not store or sell your raw voice recordings.",
  },
  {
    question: "Which Indic languages are supported currently?",
    answer:
      "Indica currently provides end-to-end speech recognition and voice synthesis for 13+ languages: English, Hindi (हिन्दी), Bengali (বাংলা), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Gujarati (ગુજરાતી), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Punjabi (ਪੰਜਾਬੀ), Odia (ଓଡ଼ିଆ), Assamese, and Urdu.",
  },
  {
    question: "How is Indica different from Google Assistant, Siri, or Alexa?",
    answer:
      "Generic global voice assistants were built with English-first acoustics and treated Indic languages as secondary translations. Indica was engineered ground-up for Bharat—supporting rich regional colloquialisms, dialect nuances, multi-turn reasoning, and sub-200ms real-time audio playback.",
  },
];

// Pre-computed deterministic integer coordinates with GPU scale factors (120 FPS Zero-Lag)
const HERO_ACOUSTIC_PILLARS = Array.from({ length: 68 }, (_, i) => {
  const minH = Math.round(10 + Math.sin((i / 68) * Math.PI * 3) * 6 + ((i % 4) * 3));
  const maxH = Math.round(44 + Math.sin((i / 68) * Math.PI) * 72 + ((i % 6) * 8));
  const minScale = Math.max(0.12, Number((minH / maxH).toFixed(2)));
  return {
    id: i,
    delay: `${((i * 0.07) % 2.2).toFixed(2)}s`,
    duration: `${(1.3 + ((i * 13) % 19) * 0.07).toFixed(2)}s`,
    height: `${maxH}px`,
    minScale,
  };
});

const NAV_SECTIONS = [
  { id: "architecture", label: "Architecture" },
  { id: "workers", label: "Digital Workers" },
  { id: "languages", label: "Languages" },
  { id: "capabilities", label: "Capabilities" },
  { id: "solutions", label: "Solutions" },
  { id: "comparison", label: "Comparison" },
  { id: "playground", label: "Voice Studio" },
  { id: "faq", label: "FAQ" },
];

function LiquidNavControl({ as = "a", className = "", children, ...props }) {
  const elRef = useRef(null);
  const textRef = useRef(null);
  const blobRefs = useRef([]);

  const handleMouseEnter = () => {
    elRef.current?.classList.add("is-liquid-hover");
  };

  const handleMouseMove = (e) => {
    const el = elRef.current;
    if (!el) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    if (textRef.current) {
      textRef.current.style.transform = `translate3d(${(x * 0.12).toFixed(2)}px, ${(y * 0.12).toFixed(2)}px, 0)`;
    }

    blobRefs.current.forEach((blob, idx) => {
      if (!blob) return;
      const depth = (idx + 1) * 0.08;
      blob.style.setProperty("--tx", `${(x * depth).toFixed(2)}px`);
      blob.style.setProperty("--ty", `${(y * depth).toFixed(2)}px`);
    });
  };

  const handleMouseLeave = () => {
    elRef.current?.classList.remove("is-liquid-hover");
    if (textRef.current) {
      textRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
    blobRefs.current.forEach((blob) => {
      if (!blob) return;
      blob.style.setProperty("--tx", "0px");
      blob.style.setProperty("--ty", "0px");
    });
  };

  const Tag = as;
  return (
    <Tag
      ref={elRef}
      className={`t-liquid-btn ${className}`.trim()}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      <span ref={textRef} className="t-text">
        {children}
      </span>
      <span className="t-blob-container" aria-hidden="true">
        <span className="t-blob t-blob-base" />
        {[1, 2, 3, 4].map((n, idx) => (
          <span
            key={n}
            ref={(node) => {
              blobRefs.current[idx] = node;
            }}
            className={`t-blob t-blob-${n}`}
          />
        ))}
      </span>
    </Tag>
  );
}

export function IndicaLandingPage({ onLaunchApp, onLaunchLiveAssistant }) {
  const { openAuthModal, isAuthenticated } = useAuth();
  const { isSpeaking: isPlayingAudio, speak, stopAudio } = useAudioPlayer();

  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [activeCodeTab, setActiveCodeTab] = useState("javascript");
  const [copiedCode, setCopiedCode] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const [isInstalledApp, setIsInstalledApp] = useState(false);
  const [installFeedback, setInstallFeedback] = useState("");
  const [showBrowserInstallGuide, setShowBrowserInstallGuide] = useState(false);
  const [liveStatus, setLiveStatus] = useState({ model: "Connecting...", latencyMs: null, healthy: true, detail: "Checking active AI engine" });
  const [landingTheme, setLandingTheme] = useState("light");

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedTheme = localStorage.getItem("indica_landing_theme_v1");
      if (savedTheme === "dark" || savedTheme === "light") {
        setLandingTheme(savedTheme);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLandingTheme = () => {
    setLandingTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("indica_landing_theme_v1", next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const containerRef = useRef(null);
  const currentPrompt = SAMPLE_PROMPTS[selectedPromptIdx];

  // Dynamic Scroll Unlock for smooth 120 FPS natural scrolling
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflowY;
    const prevBodyOverflow = document.body.style.overflowY;
    const prevHtmlHeight = document.documentElement.style.height;
    const prevBodyHeight = document.body.style.height;

    document.documentElement.style.overflowY = "auto";
    document.body.style.overflowY = "visible";
    document.documentElement.style.height = "auto";
    document.body.style.height = "auto";

    return () => {
      document.documentElement.style.overflowY = prevHtmlOverflow;
      document.body.style.overflowY = prevBodyOverflow;
      document.documentElement.style.height = prevHtmlHeight;
      document.body.style.height = prevBodyHeight;
    };
  }, []);

  // Track PWA desktop installation readiness & standalone display state
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncPwaState = () => {
      const standalone =
        window.matchMedia?.("(display-mode: standalone)")?.matches ||
        window.navigator?.standalone === true;
      setIsInstalledApp(Boolean(standalone));
      setCanInstallPwa(Boolean(window.__indicaInstallPrompt));
    };
    syncPwaState();
    window.addEventListener("indica:pwa-status", syncPwaState);
    return () => window.removeEventListener("indica:pwa-status", syncPwaState);
  }, []);

  // Poll /api/health once on mount and periodically to display real active model connection & latency in header
  useEffect(() => {
    let active = true;
    const formatModelLabel = (rawAi = "") => {
      const s = String(rawAi || "").toLowerCase();
      if (s.includes("gemini")) return "Gemini 2.5";
      if (s.includes("groq")) return "Groq Fast";
      if (s.includes("openai")) return "OpenAI";
      return "Indica Core";
    };

    const probeHealth = async () => {
      const t0 = performance.now();
      try {
        const res = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(5000) });
        const latencyMs = Math.max(1, Math.round(performance.now() - t0));
        if (!res.ok) throw new Error("Health check error");
        const data = await res.json();
        if (!active) return;
        const aiName = data?.providers?.ai || "live-model";
        const ttsName = data?.providers?.tts || "neural";
        setLiveStatus({
          model: formatModelLabel(aiName),
          latencyMs,
          healthy: data?.status === "healthy",
          detail: `Active: ${aiName} · Voice: ${ttsName} · RTT: ${latencyMs}ms`,
        });
      } catch {
        if (!active) return;
        setLiveStatus((prev) => ({
          ...prev,
          model: prev.model === "Connecting..." ? "Local Ready" : prev.model,
          healthy: false,
          detail: "Status check offline — retrying automatically",
        }));
      }
    };

    void probeHealth();
    const interval = setInterval(probeHealth, 60000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleInstallDesktopApp = async () => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage?.setItem("indica_desktop_auto_wake", "1");
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("indica:enable-desktop-wake"));

    const promptEvent = window.__indicaInstallPrompt;
    if (promptEvent && typeof promptEvent.prompt === "function") {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === "accepted") {
          window.__indicaInstallPrompt = null;
          setCanInstallPwa(false);
          setIsInstalledApp(true);
          setInstallFeedback("Indica Desktop App installed. Hay Indica auto-wake is enabled.");
          return;
        }
      } catch {
        // fall through to browser menu guide
      }
    }
    setShowBrowserInstallGuide((prev) => !prev);
    setInstallFeedback("Hay Indica auto-wake is armed. Use Chrome or Edge's Install icon in the address bar, or use the Windows Auto-Start script below.");
  };

  const handleDownloadWindowsLauncher = () => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage?.setItem("indica_desktop_auto_wake", "1");
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("indica:enable-desktop-wake"));
    const url = `/api/desktop-launcher?os=windows&origin=${encodeURIComponent(window.location.origin)}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = "Indica-Desktop-Setup.bat";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setInstallFeedback("Downloading Indica-Desktop-Setup.bat — run it once to add Indica to Windows Startup and launch in app mode.");
  };

  // High-performance 120 FPS Scroll-driven Reveal Observer + Continuous Live Scroll Scrub
  useEffect(() => {
    const revealElements = Array.from(document.querySelectorAll(".scroll-reveal"));
    const liveElements = Array.from(document.querySelectorAll("[data-live-scroll]"));
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reduceMotion) {
      revealElements.forEach((el) => el.classList.add("revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    revealElements.forEach((el) => observer.observe(el));

    // Reveal anything already inside or above the viewport on initial paint (handles hash-anchor loads)
    const vhInit = window.innerHeight || 800;
    revealElements.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vhInit * 0.96) {
        el.classList.add("revealed");
        observer.unobserve(el);
      }
    });

    // Coalesced 120 FPS live scroll scrub driving `--scroll-p` (-1..1) & `--hero-scroll` (0..1)
    let rafId = 0;
    const heroEl = containerRef.current?.querySelector?.(".editorial-hero-section");
    const updateLiveScrollProgress = () => {
      rafId = 0;
      const vh = window.innerHeight || 800;
      const centerVp = vh * 0.5;
      const normRange = vh * 0.65;

      if (heroEl) {
        const scrollTop = window.scrollY || window.pageYOffset || 0;
        const heroP = Math.max(0, Math.min(1, scrollTop / Math.max(320, vh * 0.72)));
        heroEl.style.setProperty("--hero-scroll", heroP.toFixed(3));
        containerRef.current?.style.setProperty("--nav-scroll-blur", heroP.toFixed(3));
      }

      for (const el of liveElements) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;

        if (rect.top < vh * 0.94 && !el.classList.contains("revealed") && el.classList.contains("scroll-reveal")) {
          el.classList.add("revealed");
          observer.unobserve(el);
        }

        const centerEl = rect.top + rect.height * 0.5;
        const rawP = (centerEl - centerVp) / Math.max(1, normRange);
        const clampedP = Math.max(-1, Math.min(1, rawP));
        el.style.setProperty("--scroll-p", clampedP.toFixed(3));
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateLiveScrollProgress);
      }
    };

    updateLiveScrollProgress();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", resizeAndScrollHandler, { passive: true });

    // Pointer-driven 3D Tilt + Moving Specular Glare on Interactive Landing Cards
    const supportsHover = window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
    const tiltCards = supportsHover
      ? Array.from(document.querySelectorAll(".editorial-worker-card, .editorial-pastel-card, .editorial-solution-card, .editorial-studio-card"))
      : [];
    const tiltCleanups = [];

    for (const card of tiltCards) {
      let cardRaf = 0;
      let latestEvt = null;
      const applyCardTilt = () => {
        cardRaf = 0;
        if (!latestEvt) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const rx = Math.max(-1, Math.min(1, ((latestEvt.clientX - rect.left) / rect.width - 0.5) * 2));
        const ry = Math.max(-1, Math.min(1, ((latestEvt.clientY - rect.top) / rect.height - 0.5) * 2));
        const glareX = Math.max(0, Math.min(100, ((latestEvt.clientX - rect.left) / rect.width) * 100));
        const glareY = Math.max(0, Math.min(100, ((latestEvt.clientY - rect.top) / rect.height) * 100));
        card.style.setProperty("--mx", rx.toFixed(3));
        card.style.setProperty("--my", ry.toFixed(3));
        card.style.setProperty("--glare-x", `${glareX.toFixed(1)}%`);
        card.style.setProperty("--glare-y", `${glareY.toFixed(1)}%`);
        card.style.setProperty("--tilt-active", "1");
      };
      const onCardMove = (evt) => {
        latestEvt = evt;
        if (!cardRaf) cardRaf = requestAnimationFrame(applyCardTilt);
      };
      const onCardLeave = () => {
        if (cardRaf) {
          cancelAnimationFrame(cardRaf);
          cardRaf = 0;
        }
        latestEvt = null;
        card.style.setProperty("--mx", "0");
        card.style.setProperty("--my", "0");
        card.style.setProperty("--tilt-active", "0");
      };
      card.addEventListener("pointermove", onCardMove, { passive: true });
      card.addEventListener("pointerleave", onCardLeave, { passive: true });
      tiltCleanups.push(() => {
        if (cardRaf) cancelAnimationFrame(cardRaf);
        card.removeEventListener("pointermove", onCardMove);
        card.removeEventListener("pointerleave", onCardLeave);
      });
    }

    // Dynamic cursor rim-light tracking on the liquid-glass capsule navbar
    const navBarEl = containerRef.current?.querySelector?.(".floating-capsule-nav");
    if (navBarEl && supportsHover) {
      let navRaf = 0;
      let navEvt = null;
      const updateNavRimLight = () => {
        navRaf = 0;
        if (!navEvt) return;
        const r = navBarEl.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const xPct = Math.max(0, Math.min(100, ((navEvt.clientX - r.left) / r.width) * 100));
        const yPct = Math.max(0, Math.min(100, ((navEvt.clientY - r.top) / r.height) * 100));
        navBarEl.style.setProperty("--nav-glow-x", `${xPct.toFixed(1)}%`);
        navBarEl.style.setProperty("--nav-glow-y", `${yPct.toFixed(1)}%`);
        navBarEl.style.setProperty("--nav-glow-on", "1");
      };
      const onNavMove = (e) => {
        navEvt = e;
        if (!navRaf) navRaf = requestAnimationFrame(updateNavRimLight);
      };
      const onNavLeave = () => {
        if (navRaf) {
          cancelAnimationFrame(navRaf);
          navRaf = 0;
        }
        navEvt = null;
        navBarEl.style.setProperty("--nav-glow-on", "0");
      };
      navBarEl.addEventListener("pointermove", onNavMove, { passive: true });
      navBarEl.addEventListener("pointerleave", onNavLeave, { passive: true });
      tiltCleanups.push(() => {
        if (navRaf) cancelAnimationFrame(navRaf);
        navBarEl.removeEventListener("pointermove", onNavMove);
        navBarEl.removeEventListener("pointerleave", onNavLeave);
      });
    }

    function resizeAndScrollHandler() {
      handleScroll();
    }

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", resizeAndScrollHandler);
      if (rafId) cancelAnimationFrame(rafId);
      for (const cleanup of tiltCleanups) cleanup();
    };
  }, []);

  // Auth Gate: unauthenticated users open auth modal first
  const handleLaunchWithAuth = (query, language) => {
    stopAudio();
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (onLaunchApp) {
      onLaunchApp(query, language);
    }
  };

  const handleScrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNavClick = (e, targetId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleToggleAudio = () => {
    if (isPlayingAudio) {
      stopAudio();
    } else {
      void speak(currentPrompt.audioResponse, currentPrompt.lang);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(CODE_EXAMPLES[activeCodeTab]);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className={`editorial-page ${landingTheme === "dark" ? "is-theme-dark" : ""}`} data-theme={landingTheme} ref={containerRef}>
      {/* SVG Gooey Filter for Navbar Hover Liquid Buttons */}
      <svg className="t-gooey-svg" xmlns="http://www.w3.org/2000/svg" version="1.1" aria-hidden="true">
        <defs>
          <filter id="t-gooey-effect">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* =========================================================================
          1. FLOATING ROUNDED CAPSULE NAVIGATION BAR (FIXED TOP, LIQUID GLASS)
          ========================================================================= */}
      <div className="floating-capsule-nav-wrapper">
        <header className="floating-capsule-nav">
          {/* Brand Left - Pure Stylized Designer Wordmark */}
          <div
            className="designer-brand-wordmark"
            onClick={handleScrollToTop}
            role="button"
            tabIndex={0}
            title="Indica AI"
          >
            <span className="wordmark-main">
              Indic<span className="wordmark-highlight">a</span>
            </span>
          </div>

          {/* Links Center - Every section as a visible Gooey Liquid Button, strictly 1 Line */}
          <nav
            className="capsule-nav-links"
            style={{
              display: "flex",
              flexWrap: "nowrap",
              whiteSpace: "nowrap",
              gap: "8px",
            }}
          >
            {NAV_SECTIONS.map((sec) => (
              <LiquidNavControl
                as="a"
                key={sec.id}
                href={`#${sec.id}`}
                onClick={(e) => handleNavClick(e, sec.id)}
                className="capsule-nav-link liquid-glass-btn"
                style={{
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  wordBreak: "keep-all",
                  lineHeight: 1,
                }}
              >
                <span style={{ whiteSpace: "nowrap" }}>{sec.label}</span>
              </LiquidNavControl>
            ))}
          </nav>

          {/* Right Actions: Theme Switch + Live Model & Latency Badge + Filled Liquid CTA + Mobile Menu Button */}
          <div className="capsule-nav-actions">
            <button
              type="button"
              className="capsule-theme-toggle-btn"
              onClick={toggleLandingTheme}
              aria-label={landingTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={landingTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              <span className="capsule-theme-icon-wrap" aria-hidden="true">
                {landingTheme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              </span>
            </button>
            <div className={`capsule-badge-chip is-live-status ${liveStatus.healthy ? "is-online" : "is-offline"}`} title={liveStatus.detail}>
              <span className="capsule-live-dot" aria-hidden="true" />
              <span>{liveStatus.model}</span>
              {liveStatus.latencyMs !== null && (
                <span className="capsule-live-latency">{liveStatus.latencyMs}ms</span>
              )}
            </div>
            <LiquidNavControl
              as="button"
              type="button"
              className="capsule-cta-btn"
              onClick={() => handleLaunchWithAuth()}
            >
              <Mic size={14} />
              <span className="capsule-cta-text">Talk to Indica</span>
              <span className="capsule-cta-text-mobile">Talk</span>
            </LiquidNavControl>

            {/* Mobile View Sections Menu Toggle */}
            <button
              type="button"
              className="capsule-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open sections menu"}
              title="Toggle Sections"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>

        {/* Mobile View Dropdown Liquid Glass Sections Tray */}
        {mobileMenuOpen && (
          <div className="capsule-mobile-liquid-tray">
            <div className="capsule-mobile-tray-grid">
              {NAV_SECTIONS.map((sec) => (
                <LiquidNavControl
                  as="a"
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={(e) => handleNavClick(e, sec.id)}
                  className="capsule-mobile-tray-link liquid-glass-btn"
                  style={{ whiteSpace: "nowrap", wordBreak: "keep-all" }}
                >
                  <span style={{ whiteSpace: "nowrap" }}>{sec.label}</span>
                  <ArrowRight size={13} />
                </LiquidNavControl>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          2. FULL-BLEED NEURAL ACOUSTIC HORIZON HERO SECTION (120 FPS UNIFIED PC & MOBILE)
          ========================================================================= */}
      <section className="editorial-hero-section">
        {/* Live 120 FPS Neural Acoustic Canvas & Concentric Mist Field */}
        <HeroAcousticHorizonCanvas />

        {/* Ambient Acoustic Soundwave Mesh */}
        <div className="hero-acoustic-mesh" aria-hidden="true">
          <div className="acoustic-wave-path" />
        </div>

        <div className="editorial-container editorial-hero-content">
          <div className="hero-title-aurora-glow" aria-hidden="true" />
          <h1 className="editorial-display-xl editorial-hero-title">
            Every Voice Has a Question.<br />
            <span className="hero-brand-wordmark">
              Indic<span className="wordmark-highlight">a</span>
            </span>{" "}
            Has the Answer.
          </h1>

          <p className="editorial-hero-subtitle">
            Indica replaces awkward machine transliteration with native acoustic reasoning.
            Speak in any Indian dialect—Indica retrieves live multi-engine evidence, analyzes
            dense documents, and speaks with human warmth.
          </p>

          <div className="editorial-hero-actions">
            <LiquidNavControl
              as="button"
              type="button"
              className="editorial-pill-btn-black editorial-liquid-hero-btn"
              onClick={() => {
                if (onLaunchLiveAssistant) onLaunchLiveAssistant();
                else handleLaunchWithAuth();
              }}
            >
              <Mic size={16} />
              <span>Talk to Indica Live</span>
            </LiquidNavControl>

            <LiquidNavControl
              as="button"
              type="button"
              className="editorial-pill-btn-outline-black editorial-liquid-hero-btn"
              onClick={() => handleLaunchWithAuth()}
            >
              <span>Open Search Workspace</span>
              <ArrowRight size={15} />
            </LiquidNavControl>
          </div>
        </div>

        {/* Live Acoustic Frequency Waveform Pillars (Rising upwards from bottom edge - Pure White, 120 FPS GPU Accelerated) */}
        <div className="hero-bottom-acoustic-pillars" aria-hidden="true" suppressHydrationWarning>
          {HERO_ACOUSTIC_PILLARS.map((p) => (
            <span
              key={p.id}
              className="hero-acoustic-pillar"
              suppressHydrationWarning
              style={{
                "--idx": p.id,
                "--delay": p.delay,
                "--duration": p.duration,
                "--h": p.height,
                "--min-scale": p.minScale,
              }}
            />
          ))}
        </div>
      </section>

      {/* =========================================================================
          3. EDITORIAL METRICS SPREAD BAND (BONE #f6f5f5, HAIRLINE DIVIDERS)
          ========================================================================= */}
      <section className="editorial-metrics-band">
        <div className="editorial-container">
          <div className="editorial-metrics-grid">
            {METRICS_LIST.map((metric, i) => (
              <div
                key={i}
                className={`editorial-metric-col scroll-reveal sr-metric-3d scroll-delay-${i + 1}`}
                data-live-scroll
                style={{ "--metric-dir": i === 0 ? -1 : i === 1 ? -0.35 : i === 2 ? 0.35 : 1 }}
              >
                <div className="editorial-metric-val">{metric.value}</div>
                <div className="editorial-metric-label">{metric.label}</div>
                <div className="editorial-metric-sub">{metric.hint}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full-screen pinned arc carousel: the voice-to-answer journey */}
      <IndicaArcCarousel />

      {/* =========================================================================
          4. FEATURED DIGITAL WORKERS (PORTRAIT CARDS, 32PX RADIUS, LIVE STATUS)
          ========================================================================= */}
      <section id="workers" className="editorial-workers-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Digital Workers</span>
            <h2 className="editorial-heading-lg">
              Specialized linguistic agents for every corner of Bharat.
            </h2>
          </div>

          <div className="editorial-workers-grid">
            {DIGITAL_WORKERS.map((worker, idx) => (
              <div
                key={worker.id}
                className={`editorial-worker-card scroll-reveal sr-fan scroll-delay-${idx + 1}`}
                data-live-scroll
                style={{
                  "--fan-dir": idx === 0 ? -1.4 : idx === 1 ? -0.4 : idx === 2 ? 0.4 : 1.4,
                  "--fan-depth": idx === 0 || idx === 3 ? "-12px" : "-5px",
                }}
              >
                <div className="editorial-worker-image-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={worker.image}
                    alt={worker.name}
                    className="editorial-worker-img"
                    loading="lazy"
                  />
                  <div className="editorial-worker-badge">
                    <span className="worker-status-dot" />
                    <span>Active • {worker.speed}</span>
                  </div>
                </div>

                <div className="editorial-worker-info">
                  <div className="editorial-worker-name">{worker.name}</div>
                  <div className="editorial-worker-role">{worker.role}</div>
                  <p className="editorial-worker-desc">{worker.bio}</p>

                  <LiquidNavControl
                    as="button"
                    type="button"
                    className="editorial-pill-btn-outline-black editorial-liquid-card-btn"
                    onClick={() => handleLaunchWithAuth(worker.sampleQuery, worker.lang)}
                  >
                    <span>Converse with {worker.name}</span>
                    <ArrowRight size={14} />
                  </LiquidNavControl>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          LANGUAGES & DIALECT MATRIX: 13+ SCHEDULED LANGUAGES
          ========================================================================= */}
      <section id="languages" className="editorial-languages-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Linguistic Sovereignty</span>
            <h2 className="editorial-heading-lg">
              13+ Scheduled languages. 100+ Regional dialects.
            </h2>
            <p className="editorial-body" style={{ maxWidth: "700px", color: "var(--ed-smoke)" }}>
              No translations. No Latin transliteration crutches. Direct acoustic-to-semantic understanding across India&apos;s linguistic topography.
            </p>
          </div>

          <div className="editorial-lang-grid">
            {INDIC_LANGUAGES_MATRIX.map((lang, idx) => (
              <div
                key={lang.code}
                className="editorial-lang-card scroll-reveal sr-wave"
                data-live-scroll
                style={{
                  "--wave-x": idx % 2 === 0 ? "-18px" : "18px",
                  "--wave-delay": `${((idx % 4) * 0.06).toFixed(2)}s`,
                }}
                onClick={() => handleLaunchWithAuth(lang.sampleQuery, lang.code)}
                role="button"
                tabIndex={0}
                title={`Converse in ${lang.name}`}
              >
                <div className="lang-card-header">
                  <div className="lang-native-script">{lang.native}</div>
                  <span className="lang-speed-badge">{lang.speed}</span>
                </div>
                <div className="lang-english-name">{lang.name}</div>
                <p className="lang-dialects-text">{lang.dialects}</p>
                <div className="lang-card-action">
                  <span>Converse in {lang.name}</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          5. PASTEL VARIANT FEATURE CARDS (THE ONLY COLOR PUNCTUATION ON LIGHT SPREAD)
          ========================================================================= */}
      <section id="capabilities" className="editorial-pastels-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Capabilities</span>
            <h2 className="editorial-heading-lg">
              Engineered with extreme acoustic rigor.
            </h2>
          </div>

          <div className="editorial-pastels-grid">
            {/* 1. Dusty Sky (#c5d5e8) */}
            <div className="editorial-pastel-card pastel-dusty-sky scroll-reveal sr-door-left scroll-delay-1" data-live-scroll>
              <div>
                <div className="editorial-pastel-tag">Multimodal Reasoning</div>
                <h3 className="editorial-pastel-heading">
                  Smart Document &amp; Medical OCR Scanner.
                </h3>
                <p className="editorial-pastel-body">
                  Upload patient prescriptions, blood panels, resumes, or financial bills.
                  Indica analyzes every cell and explains the document with human warmth in your mother tongue.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">100% Offline OCR</span>
                <ArrowUpRight size={18} />
              </div>
            </div>

            {/* 2. Mist Mint (#d4e6eb) */}
            <div className="editorial-pastel-card pastel-mist-mint scroll-reveal sr-door-right scroll-delay-2" data-live-scroll>
              <div>
                <div className="editorial-pastel-tag">Live Grounding</div>
                <h3 className="editorial-pastel-heading">
                  Real-time multi-engine evidence, zero hallucination.
                </h3>
                <p className="editorial-pastel-body">
                  Autonomous web crawlers cross-reference live commodity prices, cricket scores,
                  and local news across verified regional sources with full citation trails.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">Multi-Engine Verification</span>
                <ArrowUpRight size={18} />
              </div>
            </div>

            {/* 3. Wisteria (#efe5f9) */}
            <div className="editorial-pastel-card pastel-wisteria scroll-reveal sr-door-left scroll-delay-2" data-live-scroll>
              <div>
                <div className="editorial-pastel-tag">Acoustic Intelligence</div>
                <h3 className="editorial-pastel-heading">
                  Dialects, accents &amp; effortless code-switching.
                </h3>
                <p className="editorial-pastel-body">
                  From colloquial Delhi Hinglish to rural Bengali and Tanglish, Indica&apos;s dual-token
                  models eliminate accent penalties and awkward mishears.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">13+ Scheduled Languages</span>
                <ArrowUpRight size={18} />
              </div>
            </div>

            {/* 4. Desert Clay (#e7d3bf) */}
            <div className="editorial-pastel-card pastel-desert-clay scroll-reveal sr-door-right scroll-delay-3" data-live-scroll>
              <div>
                <div className="editorial-pastel-tag">Hands-Free Execution</div>
                <h3 className="editorial-pastel-heading">
                  Complete complex workflows without touching a screen.
                </h3>
                <p className="editorial-pastel-body">
                  Manage daily agendas, draft bilingual emails, inspect technical specs, and
                  summarize papers entirely through spoken conversational flow.
                </p>
              </div>
              <div className="editorial-pastel-footer">
                <span className="editorial-pastel-badge">Autonomous Workflows</span>
                <ArrowUpRight size={18} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ENTERPRISE SOLUTIONS: CRITICAL SECTORS FOR BHARAT
          ========================================================================= */}
      <section id="solutions" className="editorial-solutions-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Enterprise Solutions</span>
            <h2 className="editorial-heading-lg">
              Empowering India&apos;s critical infrastructure.
            </h2>
            <p className="editorial-body" style={{ maxWidth: "680px", color: "var(--ed-smoke)" }}>
              From rural mandi merchants to Tier-1 hospital emergency rooms, Indica delivers high-trust vernacular automation.
            </p>
          </div>

          <div className="editorial-solutions-grid">
            {INDIC_SOLUTIONS.map((sol, idx) => (
              <div
                key={sol.sector}
                className={`editorial-solution-card scroll-reveal sr-tilt-rise scroll-delay-${(idx % 6) + 1}`}
                data-live-scroll
              >
                <div className="solution-sector-tag">{sol.sector}</div>
                <h3 className="solution-title">{sol.title}</h3>
                <p className="solution-body">{sol.body}</p>
                <div className="solution-footer">
                  <span className="solution-badge">{sol.badge}</span>
                  <LiquidNavControl
                    as="button"
                    type="button"
                    className="editorial-pill-btn-outline-black editorial-liquid-compact-btn"
                    style={{ padding: "6px 14px", fontSize: "12px" }}
                    onClick={() => handleLaunchWithAuth(`Tell me about Indica solutions for ${sol.sector}`, "en")}
                  >
                    <span>Explore Use Case</span>
                    <ArrowRight size={13} />
                  </LiquidNavControl>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          6. DARK NARRATIVE BAND (DEEP TEAL #0b252a, CONTINUOUS FLOWING MARQUEE)
          ========================================================================= */}
      <section className="editorial-narrative-section">
        <div className="editorial-container editorial-narrative-inner">
          <span className="editorial-eyebrow scroll-reveal sr-curtain" data-live-scroll style={{ color: "var(--ed-mist-mint)" }}>
            The Architecture of Bharat
          </span>

          <h2 className="editorial-display editorial-narrative-title scroll-reveal sr-curtain scroll-delay-1" data-live-scroll>
            Designed for Bharat. Engineered with zero compromises.
          </h2>

          <p className="editorial-narrative-desc scroll-reveal sr-curtain scroll-delay-2" data-live-scroll>
            The first conversational AI built ground-up for the rich linguistic diversity,
            subtle tonal cadence, and real-world multi-dialect speech of the Indian subcontinent.
          </p>

          {/* Continuous Flowing Tag Marquee */}
          <div className="editorial-marquee-wrap">
            <div className="editorial-marquee-track">
              <span className="editorial-tag-pill">13+ Native Accents</span>
              <span className="editorial-tag-pill">100% Offline OCR</span>
              <span className="editorial-tag-pill">&lt; 180ms Neural Latency</span>
              <span className="editorial-tag-pill">Zero Data Retention</span>
              <span className="editorial-tag-pill">Dual-Token Acoustic Decoder</span>
              <span className="editorial-tag-pill">Groq LLaMA 3.3 70B</span>
              <span className="editorial-tag-pill">RAM-Only Vault</span>
              {/* Duplicate track for seamless infinite scroll */}
              <span className="editorial-tag-pill">13+ Native Accents</span>
              <span className="editorial-tag-pill">100% Offline OCR</span>
              <span className="editorial-tag-pill">&lt; 180ms Neural Latency</span>
              <span className="editorial-tag-pill">Zero Data Retention</span>
              <span className="editorial-tag-pill">Dual-Token Acoustic Decoder</span>
              <span className="editorial-tag-pill">Groq LLaMA 3.3 70B</span>
              <span className="editorial-tag-pill">RAM-Only Vault</span>
            </div>
          </div>

          <button
            type="button"
            className="editorial-pill-btn-white scroll-reveal sr-zoom-pop scroll-delay-2"
            onClick={() => {
              if (onLaunchLiveAssistant) onLaunchLiveAssistant();
              else handleLaunchWithAuth();
            }}
          >
            <Mic size={16} />
            <span>Experience Indica Live</span>
          </button>
        </div>
      </section>

      {/* =========================================================================
          BENCHMARK COMPARISON MATRIX: INDICA VS GENERIC GLOBAL ASSISTANTS
          ========================================================================= */}
      <section id="comparison" className="editorial-comparison-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll style={{ textAlign: "center" }}>
            <span className="editorial-eyebrow">Benchmark Comparison</span>
            <h2 className="editorial-heading-lg">
              Indica AI vs. Generic Global Voice Assistants.
            </h2>
            <p className="editorial-body" style={{ maxWidth: "650px", margin: "0 auto", color: "var(--ed-smoke)" }}>
              Why global English-first models fail in India, and how Indica&apos;s native neural architecture sets a new standard.
            </p>
          </div>

          <div className="editorial-comparison-table-wrap scroll-reveal sr-table-wipe" data-live-scroll>
            <table className="comparison-table">
              <thead>
                <tr>
                  <th style={{ width: "26%" }}>Dimension</th>
                  <th style={{ width: "37%" }}>Generic Global Assistants (Siri / Alexa / Google)</th>
                  <th style={{ width: "37%" }} className="col-indica">Indica AI</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr key={idx} style={{ "--row-idx": idx }}>
                    <td className="comparison-dim">{row.feature}</td>
                    <td className="comparison-generic">{row.generic}</td>
                    <td className="comparison-indica">
                      <span className="indica-check-icon">&#10003;</span>
                      <span>{row.indica}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* =========================================================================
          7. INTERACTIVE VOICE STUDIO / PLAYGROUND (SANDSTONE #f5ece5, DANCING EQ)
          ========================================================================= */}
      <section id="playground" className="editorial-studio-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Acoustic Studio</span>
            <h2 className="editorial-heading-lg">
              Hear the cadence in your language.
            </h2>
          </div>

          <div className="editorial-studio-card scroll-reveal sr-console-lift" data-live-scroll>
            {/* Prompt Selector Pills */}
            <div className="editorial-prompt-pills">
              {SAMPLE_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`editorial-prompt-pill ${selectedPromptIdx === idx ? "active" : ""}`}
                  style={{ "--pill-idx": idx }}
                  onClick={() => {
                    stopAudio();
                    setSelectedPromptIdx(idx);
                  }}
                >
                  <span>{prompt.label}</span>
                </button>
              ))}
            </div>

            {/* Spoken Query Display */}
            <div style={{ marginBottom: "24px" }}>
              <div className="editorial-caption" style={{ color: "#777", marginBottom: "8px" }}>
                Spoken Query • {currentPrompt.region}
              </div>
              <div className="editorial-heading" style={{ color: "var(--ed-obsidian)" }}>
                &ldquo;{currentPrompt.text}&rdquo;
              </div>
            </div>

            {/* Audio Synthesis Playback Box with Dancing EQ */}
            <div className="editorial-audio-player-box">
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <button
                  type="button"
                  className="editorial-pill-btn-black"
                  onClick={handleToggleAudio}
                  style={{ width: "48px", height: "48px", padding: 0 }}
                  title={isPlayingAudio ? "Pause speech" : "Play speech response"}
                >
                  {isPlayingAudio ? <Pause size={18} /> : <Play size={18} />}
                </button>
                <div>
                  <div style={{ fontFamily: "var(--ed-sans)", fontSize: "14px", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>{isPlayingAudio ? "Streaming Spoken Audio..." : "Indica Neural Audio Response"}</span>
                    {/* Dancing Equalizer Strip */}
                    <div className="studio-audio-eq-strip">
                      {[...Array(10)].map((_, i) => (
                        <span
                          key={i}
                          className={`studio-eq-bar ${isPlayingAudio ? "active" : ""}`}
                          style={{ animationDelay: `${(i * 0.08).toFixed(2)}s` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div style={{ fontFamily: "var(--ed-serif)", fontSize: "13.5px", color: "#666" }}>
                    {currentPrompt.label} ({currentPrompt.region}) • Ultra-Low Latency
                  </div>
                </div>
              </div>

              <LiquidNavControl
                as="button"
                type="button"
                className="editorial-pill-btn-outline-black editorial-liquid-card-btn"
                onClick={() => handleLaunchWithAuth(currentPrompt.text, currentPrompt.lang)}
              >
                <span>Ask this in Workspace</span>
                <ArrowRight size={14} />
              </LiquidNavControl>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          DATA SOVEREIGNTY & PRIVACY PILLARS
          ========================================================================= */}
      <section id="trust" className="editorial-trust-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Trust &amp; Privacy</span>
            <h2 className="editorial-heading-lg">
              Your voice is yours alone. Zero retention.
            </h2>
            <p className="editorial-body" style={{ maxWidth: "660px", color: "var(--ed-smoke)" }}>
              Built from day one with architectural privacy guarantees, adhering strictly to Indian data sovereignty guidelines.
            </p>
          </div>

          <div className="editorial-trust-grid">
            {TRUST_PILLARS.map((pillar, idx) => {
              const IconComp = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className={`editorial-trust-card scroll-reveal sr-trust-pillar scroll-delay-${idx + 1}`}
                  data-live-scroll
                  style={{
                    "--pillar-offset": idx % 2 === 0 ? "0px" : "20px",
                    "--pillar-parallax": idx % 2 === 0 ? "-10px" : "6px",
                  }}
                >
                  <div className="trust-icon-box">
                    <IconComp size={22} />
                  </div>
                  <h3 className="trust-title">{pillar.title}</h3>
                  <p className="trust-desc">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          8. DEVELOPER API & SDK SECTION
          ========================================================================= */}
      <section id="developers" className="editorial-developer-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll>
            <span className="editorial-eyebrow">Developer Platform</span>
            <h2 className="editorial-heading-lg">
              Embed Indic voice intelligence in two lines of code.
            </h2>
          </div>

          <div className="editorial-code-block scroll-reveal sr-terminal-unfurl" data-live-scroll>
            <div className="editorial-code-header">
              <div className="editorial-code-tabs">
                {["javascript", "node", "curl"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`editorial-code-tab ${activeCodeTab === tab ? "active" : ""}`}
                    onClick={() => setActiveCodeTab(tab)}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="editorial-pill-btn-outline-white"
                onClick={handleCopyCode}
                style={{ padding: "6px 14px", fontSize: "12px" }}
              >
                {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedCode ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <pre className="editorial-code-pre">
              <code>{CODE_EXAMPLES[activeCodeTab]}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* =========================================================================
          8.5 DESKTOP WEB APPLICATION DOWNLOAD & AUTO-BOOT SECTION (HANDCRAFTED)
          ========================================================================= */}
      <section id="download-app" className="desktop-app-section">
        <div className="editorial-container">
          <div className="desktop-app-grid">
            <div className="desktop-app-intro scroll-reveal" data-live-scroll>
              <span className="editorial-eyebrow">Desktop Web Application</span>
              <h2 className="editorial-heading-lg desktop-app-heading">
                Keep Indica on your desktop, ready the second you open your PC.
              </h2>
              <p className="desktop-app-lead">
                Install Indica as a quiet, standalone desktop web application. When launched from your desktop or Windows startup, hands-free &ldquo;Hay Indica&rdquo; wake listening turns on automatically—while its memory keeps track of your work schedule, upcoming birthday, and everyday preferences.
              </p>

              <div className="desktop-app-actions">
                <LiquidNavControl
                  as="button"
                  type="button"
                  className="editorial-pill-btn-black editorial-liquid-card-btn desktop-primary-download-btn"
                  onClick={handleInstallDesktopApp}
                >
                  <Download size={16} />
                  <span>
                    {isInstalledApp
                      ? "Installed as Desktop App"
                      : canInstallPwa
                      ? "Download Desktop App"
                      : "Install Indica Web App"}
                  </span>
                </LiquidNavControl>

                <button
                  type="button"
                  className="desktop-startup-script-btn"
                  onClick={handleDownloadWindowsLauncher}
                >
                  <Monitor size={15} />
                  <span>Windows PC Auto-Start (.bat)</span>
                </button>
              </div>

              {(installFeedback || showBrowserInstallGuide) && (
                <div className="desktop-install-note" role="status">
                  {installFeedback && <p className="desktop-install-msg">{installFeedback}</p>}
                  {showBrowserInstallGuide && (
                    <ol className="desktop-install-steps">
                      <li>In Chrome or Microsoft Edge, click the <strong>Install app</strong> icon in the address bar (or menu → <strong>Apps → Install this site as an app</strong>).</li>
                      <li>Or run <strong>Indica-Desktop-Setup.bat</strong> once to create a Desktop icon and register Windows Startup launch with <code>?autostart=voice</code>.</li>
                      <li>Allow microphone permission once when prompted—every launch afterward arms &ldquo;Hay Indica&rdquo; automatically.</li>
                    </ol>
                  )}
                </div>
              )}
            </div>

            <div className="desktop-app-ledger scroll-reveal scroll-delay-1" data-live-scroll>
              <div className="desktop-ledger-row">
                <span className="desktop-ledger-num">01</span>
                <div className="desktop-ledger-copy">
                  <h3>Standalone Desktop Window</h3>
                  <p>Runs cleanly in its own frameless window from your Desktop or taskbar with zero tab clutter.</p>
                </div>
              </div>

              <div className="desktop-ledger-row">
                <span className="desktop-ledger-num">02</span>
                <div className="desktop-ledger-copy">
                  <h3>Hands-Free Wake on Launch</h3>
                  <p>Automatically switches disabled &ldquo;Hay Indica&rdquo; listening to ON when opened as a desktop app, so you speak without clicking.</p>
                </div>
              </div>

              <div className="desktop-ledger-row">
                <span className="desktop-ledger-num">03</span>
                <div className="desktop-ledger-copy">
                  <h3>Sharp Personal Memory</h3>
                  <p>Remembers your date of birth to wish you on your birthday, adapts to your office or college schedule, and recalls small daily notes when giving advice.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          9. FAQ ACCORDION SECTION (BONE #f6f5f5)
          ========================================================================= */}
      <section id="faq" className="editorial-faq-section">
        <div className="editorial-container">
          <div className="editorial-section-header scroll-reveal" data-live-scroll style={{ textAlign: "center" }}>
            <span className="editorial-eyebrow">Answers</span>
            <h2 className="editorial-heading-lg">
              Frequently Asked Questions.
            </h2>
          </div>

          <div className="editorial-faq-list">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className={`editorial-faq-item scroll-reveal ${idx % 2 === 0 ? "sr-faq-odd" : "sr-faq-even"} scroll-delay-${(idx % 4) + 1}`}
                >
                  <button
                    type="button"
                    className="editorial-faq-trigger"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span className="editorial-faq-q">{faq.question}</span>
                    {isOpen ? <Minus size={20} /> : <Plus size={20} />}
                  </button>
                  {isOpen && (
                    <div className="editorial-faq-answer">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          10. EDITORIAL MAGAZINE FOOTER
          ========================================================================= */}
      <footer className="editorial-footer scroll-reveal sr-footer-folio" data-live-scroll>
        <div className="editorial-container">
          <div className="editorial-footer-grid">
            <div style={{ "--col-idx": 0 }}>
              <div
                className="designer-brand-wordmark footer-brand-wordmark"
                style={{ marginBottom: "16px" }}
                onClick={handleScrollToTop}
                role="button"
                tabIndex={0}
              >
                <span className="wordmark-main">
                  Indic<span className="wordmark-highlight">a</span>
                </span>
                <span className="wordmark-badge">AI</span>
              </div>
              <p style={{ fontFamily: "var(--ed-serif)", fontSize: "14.5px", color: "#666", maxWidth: "320px", lineHeight: 1.5 }}>
                Autonomous Indic Voice Intelligence. Built ground-up for 1.4 billion people with native acoustics, multimodal reasoning, and zero latency.
              </p>
            </div>

            <div className="editorial-footer-links-col" style={{ "--col-idx": 1 }}>
              <span className="editorial-caption">Platform</span>
              <a href="#architecture" onClick={(e) => handleNavClick(e, "architecture")} className="editorial-footer-link">
                Architecture
              </a>
              <a href="#workers" onClick={(e) => handleNavClick(e, "workers")} className="editorial-footer-link">
                Digital Workers
              </a>
              <a href="#languages" onClick={(e) => handleNavClick(e, "languages")} className="editorial-footer-link">
                Languages &amp; Dialects
              </a>
              <a href="#capabilities" onClick={(e) => handleNavClick(e, "capabilities")} className="editorial-footer-link">
                Capabilities
              </a>
              <a href="#solutions" onClick={(e) => handleNavClick(e, "solutions")} className="editorial-footer-link">
                Enterprise Solutions
              </a>
              <a href="#comparison" onClick={(e) => handleNavClick(e, "comparison")} className="editorial-footer-link">
                Comparison Matrix
              </a>
              <a href="#playground" onClick={(e) => handleNavClick(e, "playground")} className="editorial-footer-link">
                Voice Studio
              </a>
              <a href="#trust" onClick={(e) => handleNavClick(e, "trust")} className="editorial-footer-link">
                Data Sovereignty
              </a>
              <a href="#download-app" onClick={(e) => handleNavClick(e, "download-app")} className="editorial-footer-link">
                Desktop Web App
              </a>
            </div>

            <div className="editorial-footer-links-col" style={{ "--col-idx": 2 }}>
              <span className="editorial-caption">Developers</span>
              <a href="#developers" onClick={(e) => handleNavClick(e, "developers")} className="editorial-footer-link">
                JavaScript API
              </a>
              <a href="#developers" onClick={(e) => handleNavClick(e, "developers")} className="editorial-footer-link">
                Node.js Client
              </a>
              <a href="#developers" onClick={(e) => handleNavClick(e, "developers")} className="editorial-footer-link">
                REST &amp; Streaming
              </a>
            </div>

            <div className="editorial-footer-links-col" style={{ "--col-idx": 3 }}>
              <span className="editorial-caption">Security &amp; Legal</span>
              <span className="editorial-footer-link">RAM-Only Buffers</span>
              <span className="editorial-footer-link">Zero Data Retention</span>
              <Link href="/terms" className="editorial-footer-link" style={{ textDecoration: "none" }}>
                Terms of Service
              </Link>
              <Link href="/privacy" className="editorial-footer-link" style={{ textDecoration: "none" }}>
                Privacy Policy
              </Link>
            </div>
          </div>

          <div className="editorial-footer-bottom">
            <span>&copy; {new Date().getFullYear()} Indica AI Inc. All rights reserved.</span>
            <span>Designed for Bharat • High-Precision Neural Acoustics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
