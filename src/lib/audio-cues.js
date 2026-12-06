"use client";

let sharedFeedbackAudioCtx = null;

export function getFeedbackAudioContext() {
    if (typeof window === "undefined") return null;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!sharedFeedbackAudioCtx || sharedFeedbackAudioCtx.state === "closed") {
            sharedFeedbackAudioCtx = new AudioCtx();
        }
        if (sharedFeedbackAudioCtx.state === "suspended") {
            void sharedFeedbackAudioCtx.resume().catch(() => {});
        }
        return sharedFeedbackAudioCtx;
    } catch {
        return null;
    }
}

/**
 * Gemini Live inspired futuristic AI activation bloom:
 * Warm filtered velvet pad swell + liquid rising pitch glide + crystal shimmer chime.
 */
export function playLiveSessionStartSound() {
    try {
        const ctx = getFeedbackAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.88, now);
        master.connect(ctx.destination);

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.Q.setValueAtTime(1.1, now);
        filter.frequency.setValueAtTime(520, now);
        filter.frequency.exponentialRampToValueAtTime(3400, now + 0.24);
        filter.connect(master);

        // Layer 1: Warm grounding harmonic swell (D4 + A4)
        const padNotes = [
            { freq: 293.66, dur: 0.52, peak: 0.08 },
            { freq: 440.0, dur: 0.48, peak: 0.065 },
        ];
        for (const pad of padNotes) {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(pad.freq, now);

            env.gain.setValueAtTime(0.0001, now);
            env.gain.linearRampToValueAtTime(pad.peak, now + 0.032);
            env.gain.exponentialRampToValueAtTime(0.0001, now + pad.dur);

            osc.connect(env);
            env.connect(filter);
            osc.start(now);
            osc.stop(now + pad.dur + 0.03);
        }

        // Layer 2: Signature liquid rising pitch glide (E5 -> F#5)
        const glideOsc = ctx.createOscillator();
        const glideEnv = ctx.createGain();
        const glideStart = now + 0.02;
        glideOsc.type = "sine";
        glideOsc.frequency.setValueAtTime(659.25, glideStart);
        glideOsc.frequency.exponentialRampToValueAtTime(739.99, glideStart + 0.11);

        glideEnv.gain.setValueAtTime(0.0001, glideStart);
        glideEnv.gain.linearRampToValueAtTime(0.095, glideStart + 0.022);
        glideEnv.gain.exponentialRampToValueAtTime(0.0001, glideStart + 0.32);

        glideOsc.connect(glideEnv);
        glideEnv.connect(filter);
        glideOsc.start(glideStart);
        glideOsc.stop(glideStart + 0.34);

        // Layer 3: Bright crystal resolve chime (A5 + soft C#6 overtone shimmer)
        const bellTime = now + 0.11;
        const bellOsc = ctx.createOscillator();
        const shimmerOsc = ctx.createOscillator();
        const bellEnv = ctx.createGain();
        const shimmerEnv = ctx.createGain();

        bellOsc.type = "sine";
        bellOsc.frequency.setValueAtTime(880.0, bellTime);

        shimmerOsc.type = "triangle";
        shimmerOsc.frequency.setValueAtTime(1108.73, bellTime);

        bellEnv.gain.setValueAtTime(0.0001, bellTime);
        bellEnv.gain.linearRampToValueAtTime(0.115, bellTime + 0.018);
        bellEnv.gain.exponentialRampToValueAtTime(0.0001, bellTime + 0.44);

        shimmerEnv.gain.setValueAtTime(0.0001, bellTime);
        shimmerEnv.gain.linearRampToValueAtTime(0.026, bellTime + 0.02);
        shimmerEnv.gain.exponentialRampToValueAtTime(0.0001, bellTime + 0.34);

        bellOsc.connect(bellEnv);
        shimmerOsc.connect(shimmerEnv);
        bellEnv.connect(filter);
        shimmerEnv.connect(filter);

        bellOsc.start(bellTime);
        shimmerOsc.start(bellTime);
        bellOsc.stop(bellTime + 0.46);
        shimmerOsc.stop(bellTime + 0.38);
    } catch {
        // ignore audio context failures
    }
}

export function playLiveSessionEndSound() {
    try {
        const ctx = getFeedbackAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1600, now);
        filter.frequency.exponentialRampToValueAtTime(520, now + 0.24);
        filter.connect(ctx.destination);

        const steps = [
            { freq: 739.99, start: 0.0, dur: 0.12, peak: 0.075 },
            { freq: 523.25, start: 0.065, dur: 0.2, peak: 0.07 },
        ];
        for (const s of steps) {
            const t0 = now + s.start;
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(s.freq, t0);

            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(s.peak, t0 + 0.014);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur);

            osc.connect(env);
            env.connect(filter);
            osc.start(t0);
            osc.stop(t0 + s.dur + 0.02);
        }
    } catch {
        // ignore
    }
}

export function playWakeEnableSound() {
    try {
        const ctx = getFeedbackAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.9, now);
        master.connect(ctx.destination);

        const notes = [
            { freq: 783.99, harmonic: 1567.98, start: 0.0, dur: 0.15, peak: 0.11 },
            { freq: 987.77, harmonic: 1975.53, start: 0.065, dur: 0.17, peak: 0.12 },
            { freq: 1174.66, harmonic: 2349.32, start: 0.135, dur: 0.28, peak: 0.13 },
        ];

        for (const n of notes) {
            const t0 = now + n.start;
            const osc = ctx.createOscillator();
            const overtone = ctx.createOscillator();
            const env = ctx.createGain();
            const overEnv = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(n.freq, t0);

            overtone.type = "triangle";
            overtone.frequency.setValueAtTime(n.harmonic, t0);

            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(n.peak, t0 + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);

            overEnv.gain.setValueAtTime(0.0001, t0);
            overEnv.gain.linearRampToValueAtTime(n.peak * 0.2, t0 + 0.01);
            overEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur * 0.72);

            osc.connect(env);
            overtone.connect(overEnv);
            env.connect(master);
            overEnv.connect(master);

            osc.start(t0);
            overtone.start(t0);
            osc.stop(t0 + n.dur + 0.02);
            overtone.stop(t0 + n.dur + 0.02);
        }
    } catch {
        // ignore
    }
}

export function playWakeDisableSound() {
    try {
        const ctx = getFeedbackAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1450, now);
        filter.connect(ctx.destination);

        const steps = [
            { fStart: 880.0, fEnd: 783.99, start: 0.0, dur: 0.11, peak: 0.095 },
            { fStart: 659.25, fEnd: 523.25, start: 0.075, dur: 0.21, peak: 0.09 },
        ];

        for (const s of steps) {
            const t0 = now + s.start;
            const osc = ctx.createOscillator();
            const env = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(s.fStart, t0);
            osc.frequency.exponentialRampToValueAtTime(s.fEnd, t0 + s.dur);

            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(s.peak, t0 + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur);

            osc.connect(env);
            env.connect(filter);

            osc.start(t0);
            osc.stop(t0 + s.dur + 0.02);
        }
    } catch {
        // ignore
    }
}
