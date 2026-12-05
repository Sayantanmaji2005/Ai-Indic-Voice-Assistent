"use client";

import { useEffect, useRef } from "react";

const JOURNEY_STAGES = [
  {
    label: "VOICE, AS YOU SPEAK",
    description:
      "Ask in Hindi, Hinglish, or your own regional dialect. Indica starts with the way you naturally speak.",
  },
  {
    label: "MEANING, NOT TRANSLATION",
    description:
      "Speech recognition follows accents and code-switching to understand the intent behind your words.",
  },
  {
    label: "EVIDENCE FROM THE WORLD",
    description:
      "Live search and document reading bring relevant sources into the conversation.",
  },
  {
    label: "A GROUNDED ANSWER",
    description:
      "Indica combines your question with the evidence and context it has gathered.",
  },
  {
    label: "BACK TO YOUR VOICE",
    description:
      "Hear a clear response in your language, then keep the conversation going naturally.",
  },
];

export function IndicaArcCarousel() {
  const wrapperRef = useRef(null);
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const backgroundPathRef = useRef(null);
  const tickPathRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    const svg = svgRef.current;
    const backgroundPath = backgroundPathRef.current;
    const tickPath = tickPathRef.current;
    if (!wrapper || !stage || !svg || !backgroundPath || !tickPath) return;

    const intro = stage.querySelector(".indica-journey-intro");
    const scrollCue = stage.querySelector(".indica-journey-scroll-cue");
    const cards = Array.from(stage.querySelectorAll(".indica-journey-card"));
    if (!cards.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return;

    let frameId = 0;
    let geometry = null;

    const measure = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const isMobile = width < 768;
      const cardWidth = cards[0].offsetWidth;
      const radius = isMobile
        ? Math.max(600, width * 1.4)
        : Math.max(1450, Math.min(1850, width * 1.08));
      const gap = isMobile
        ? Math.max(42, width * 0.12)
        : Math.max(120, Math.min(180, width * 0.11));

      // Keep the pinned scroll distance tied to the measured stage size. Using
      // vh here can disagree with 100dvh in embedded/mobile browser viewports.
      // Spread the four changes across a compact 1.4 viewport scroll distance.
      wrapper.style.height = `${height * 2.4}px`;

      const cardHeight = Math.max(...cards.map((card) => card.offsetHeight));
      const headerBottom = intro ? intro.offsetTop + intro.offsetHeight : 0;
      const cueSpace = (scrollCue?.offsetHeight || 14) + 28;
      const minAxisY = headerBottom + cardHeight / 2 + 20;
      const maxAxisY = height - cardHeight / 2 - cueSpace;
      const axisBaseline = height * (isMobile ? 0.36 : 0.48);
      const axisY = Math.min(maxAxisY, Math.max(axisBaseline, minAxisY));
      const angleStep = (cardWidth + gap) / radius;

      geometry = {
        width,
        height,
        radius,
        angleStep,
        fadeRangeDegrees: (angleStep * 180 * 1.35) / Math.PI,
        axisY,
      };

      stage.style.setProperty("--indica-journey-axis", `${geometry.axisY}px`);
      svg.style.height = `${radius * 2 + 40}px`;

      [backgroundPath, tickPath].forEach((path) => {
        path.setAttribute("cx", width / 2);
        path.setAttribute("cy", radius);
        path.setAttribute("r", radius);
      });

      render();
    };

    const render = () => {
      frameId = 0;
      if (!geometry) return;

      const travel = Math.max(1, wrapper.offsetHeight - stage.offsetHeight);
      const scrollTop = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      const wrapperDocumentTop = wrapper.getBoundingClientRect().top + scrollTop;
      const progress = Math.max(0, Math.min(1, (scrollTop - wrapperDocumentTop) / travel));
      const centerAngle = progress * (cards.length - 1) * geometry.angleStep;

      cards.forEach((card, index) => {
        const angle = index * geometry.angleStep - centerAngle;
        const x = geometry.radius * Math.sin(angle);
        const y = geometry.radius * (1 - Math.cos(angle));
        const degrees = (angle * 180) / Math.PI;
        const distance = Math.abs(degrees);
        const opacity = Math.max(0, 1 - distance / geometry.fadeRangeDegrees);
        const rotation = Math.max(-6, Math.min(6, degrees * 0.2));
        const scale = 1 - Math.min(distance / geometry.fadeRangeDegrees, 1) * 0.06;

        card.style.opacity = String(opacity);
        card.style.zIndex = String(100 - Math.round(distance));
        card.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) rotate(${rotation.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      });

    };

    const scheduleRender = () => {
      if (!frameId) frameId = window.requestAnimationFrame(render);
    };

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(stage);
    cards.forEach((card) => resizeObserver.observe(card));
    if (intro) resizeObserver.observe(intro);
    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    measure();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleRender);
      window.removeEventListener("resize", measure);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <section id="architecture" className="indica-journey-section" aria-label="The Indica voice journey">
      <div
        className="indica-journey-pin-wrapper"
        ref={wrapperRef}
      >
        <div className="indica-journey-stage" ref={stageRef}>
          <header className="indica-journey-intro">
            <span className="indica-journey-eyebrow">THE INDICA JOURNEY</span>
            <h2>From your voice to a useful answer.</h2>
            <p>Scroll through the steps behind a natural Indic conversation.</p>
          </header>
          <div className="indica-journey-margin-line" aria-hidden="true" />

          <div className="indica-journey-system">
            <svg ref={svgRef} className="indica-journey-svg" aria-hidden="true" preserveAspectRatio="none">
              <circle ref={backgroundPathRef} className="indica-journey-path" />
              <circle ref={tickPathRef} className="indica-journey-ticks" />
            </svg>

            <div className="indica-journey-cards">
              {JOURNEY_STAGES.map((card, index) => (
                <article className="indica-journey-card" key={card.label}>
                  <div className="indica-journey-card-content">
                    <h3 className="indica-journey-number">{String(index + 1).padStart(2, "0")}</h3>
                    <span className="indica-journey-pill">{card.label}</span>
                    <p>{card.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="indica-journey-scroll-cue" aria-hidden="true">
            <span /> Scroll to explore
          </div>
        </div>
      </div>
    </section>
  );
}
