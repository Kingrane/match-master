"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { TriangleRight } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";
import { Header } from "../../components/Header";

const SIZE = 360;
const CENTER = SIZE / 2;
const ARM = 140;
const RING_R = 150;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function arcPath(r: number, startDeg: number, endDeg: number) {
  const steps = Math.max(1, Math.ceil(Math.abs(endDeg - startDeg) / 3));
  const step = (endDeg - startDeg) / steps;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const p = polar(CENTER, CENTER, r, startDeg + i * step);
    d += (i === 0 ? "M" : "L") + ` ${p.x} ${p.y}`;
  }
  return d;
}

function scoreForError(err: number): number {
  if (err <= 0) return 100;
  if (err >= 180) return 0;
  const norm = err / 180;
  return Math.max(0, Math.round(100 * Math.exp(-4 * norm)));
}

function gradeFor(err: number): { label: string; tone: string } {
  if (err <= 2) return { label: "идеально", tone: "success" };
  if (err <= 5) return { label: "отлично", tone: "success" };
  if (err <= 12) return { label: "хорошо", tone: "warning" };
  if (err <= 25) return { label: "неплохо", tone: "warning" };
  if (err <= 50) return { label: "мимо", tone: "danger" };
  return { label: "далеко", tone: "danger" };
}

// Diagram during guess phase: ONLY 0 degree base line, NO ticks, NO other degree labels
function AngleDiagramGuess({ guess }: { guess: number }) {
  const gEnd = polar(CENTER, CENTER, ARM, guess);
  const zeroEnd = polar(CENTER, CENTER, ARM, 0);

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
      <circle cx={CENTER} cy={CENTER} r={RING_R} fill="none" stroke="var(--border-medium)" strokeWidth={1.5} />

      <circle cx={CENTER} cy={CENTER} r={6} fill="var(--text-primary)" />
      <circle cx={CENTER} cy={CENTER} r={2} fill="var(--bg-surface)" />

      {/* Base line 0 deg */}
      <line
        x1={CENTER}
        y1={CENTER}
        x2={zeroEnd.x}
        y2={zeroEnd.y}
        stroke="var(--text-primary)"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <text
        x={zeroEnd.x + 14}
        y={zeroEnd.y + 4}
        textAnchor="start"
        dominantBaseline="central"
        fontSize={13}
        fontFamily="var(--font-mono)"
        fill="var(--text-tertiary)"
        fontWeight={700}
      >
        0°
      </text>

      {/* Interactive Guess Line */}
      <line
        x1={CENTER}
        y1={CENTER}
        x2={gEnd.x}
        y2={gEnd.y}
        stroke="var(--accent-angle-text)"
        strokeWidth={4}
        strokeLinecap="round"
      />

      <circle cx={gEnd.x} cy={gEnd.y} r={10} fill="var(--accent-angle-text)" />
    </svg>
  );
}

// Diagram for result phase: shows target vs guess comparison
function AngleDiagramResult({ target, guess }: { target: number; guess: number }) {
  const tEnd = polar(CENTER, CENTER, ARM, target);
  const gEnd = polar(CENTER, CENTER, ARM, guess);
  const zeroEnd = polar(CENTER, CENTER, ARM, 0);

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
      <circle cx={CENTER} cy={CENTER} r={RING_R} fill="none" stroke="var(--border-medium)" strokeWidth={1.5} />

      {/* Base line 0 deg */}
      <line
        x1={CENTER}
        y1={CENTER}
        x2={zeroEnd.x}
        y2={zeroEnd.y}
        stroke="var(--text-primary)"
        strokeWidth={2.5}
        strokeLinecap="round"
      />

      {/* Target arc */}
      <path
        d={arcPath(45, 0, target)}
        fill="none"
        stroke="var(--accent-angle-text)"
        strokeWidth={2.5}
        opacity={0.6}
        strokeLinecap="round"
      />

      {/* Guess arc */}
      <path
        d={arcPath(65, 0, guess)}
        fill="none"
        stroke="#EF4444"
        strokeWidth={2}
        opacity={0.7}
        strokeLinecap="round"
        strokeDasharray="4 4"
      />

      {/* Target line */}
      <line
        x1={CENTER}
        y1={CENTER}
        x2={tEnd.x}
        y2={tEnd.y}
        stroke="var(--accent-angle-text)"
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* User guess line */}
      <line
        x1={CENTER}
        y1={CENTER}
        x2={gEnd.x}
        y2={gEnd.y}
        stroke="#EF4444"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="6 4"
      />

      <circle cx={CENTER} cy={CENTER} r={6} fill="var(--text-primary)" />
      <circle cx={CENTER} cy={CENTER} r={2} fill="var(--bg-surface)" />
    </svg>
  );
}

type Phase = "intro" | "play" | "result";

export default function AngleGame() {
  const { saveScore } = useProfile();
  const { t, language } = useLanguage();
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(1);
  const [total, setTotal] = useState(0);
  const [target, setTarget] = useState(0);
  const [guess, setGuess] = useState(45);
  const [score, setScore] = useState(0);
  const [error, setError] = useState(0);
  const [grade, setGrade] = useState<{ label: string; tone: string } | null>(null);

  const svgRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const MAX_ROUNDS = 5;

  const goHome = () => (window.location.href = "/");

  const newRound = () => {
    const angle = Math.floor(Math.random() * 360);
    setTarget(angle);
    let randStart = Math.floor(Math.random() * 340) + 10;
    if (Math.abs(randStart - angle) < 15) randStart = (angle + 180) % 360;
    setGuess(randStart);
  };

  const startGame = () => {
    setRound(1);
    setTotal(0);
    newRound();
    setPhase("play");
  };

  const submit = () => {
    let diff = Math.abs(target - guess);
    if (diff > 180) diff = 360 - diff;
    const pts = scoreForError(diff);
    setError(diff);
    setScore(pts);
    setGrade(gradeFor(diff));
    setTotal((t) => t + pts);
    setPhase("result");
  };

  const next = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("angle", total);
      goHome();
      return;
    }
    setRound((r) => r + 1);
    newRound();
    setError(0);
    setGrade(null);
    setPhase("play");
  };

  const updateGuess = useCallback((clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    let deg = Math.atan2(-y, x) * (180 / Math.PI);
    if (deg < 0) deg += 360;
    setGuess(Math.round(deg));
  }, []);

  const onDown = (e: React.PointerEvent) => {
    dragging.current = true;
    (e.target as Element).setPointerCapture(e.pointerId);
    updateGuess(e.clientX, e.clientY);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    updateGuess(e.clientX, e.clientY);
  };

  const onUp = (e: React.PointerEvent) => {
    dragging.current = false;
    (e.target as Element).releasePointerCapture(e.pointerId);
  };

  useEffect(() => {
    if (phase !== "play") return;
    const onKey = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 1 : 5;
      if (e.key === "ArrowLeft") setGuess((g) => (g + step) % 360);
      if (e.key === "ArrowRight") setGuess((g) => (g - step + 360) % 360);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header showBack gameTitle={`${t.game.angle.title} (${round}/${MAX_ROUNDS})`} />

      {phase === "intro" && (
        <main style={styles.introMain}>
          <div className="card card-angle" style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "var(--bg-surface)" }}>
              <TriangleRight size={40} style={{ color: "var(--accent-angle-text)" }} />
            </div>
            <h1 style={{ ...styles.gameTitleText, color: "var(--accent-angle-text)" }}>
              {t.game.angle.title}
            </h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "Тебе будет показан угол в градусах. Воспроизведи его на круге."
                : "An angle degree will be shown. Recreate it on the circle."}
            </p>
            <div style={styles.rulesList}>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>5</span>
                <span style={styles.ruleText}>{language === "ru" ? "раундов" : "rounds"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>0–359°</span>
                <span style={styles.ruleText}>{language === "ru" ? "угол" : "angle"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>100</span>
                <span style={styles.ruleText}>{language === "ru" ? "макс очков" : "max pts"}</span>
              </div>
            </div>
            <button
              onClick={startGame}
              className="play-btn"
              style={{ marginTop: "32px", background: "var(--accent-angle-text)", color: "#fff" }}
            >
              {language === "ru" ? "Начать игру" : "Start game"}
            </button>
          </div>
        </main>
      )}

      {phase === "play" && (
        <main style={styles.gameMain}>
          <div className="card card-angle" style={{ padding: "40px", display: "flex", flexDirection: "column", alignItems: "center", maxWidth: "480px", width: "100%" }}>
            {/* ONLY target number with degree symbol at top - NO extra labels or subtitles! */}
            <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: "56px", color: "var(--accent-angle-text)", lineHeight: 1, marginBottom: "20px" }}>
              {target}°
            </span>

            {/* Interactive diagram with ONLY 0 deg base line, NO ticks */}
            <div
              ref={svgRef}
              style={styles.angleBoxInteractive}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              <AngleDiagramGuess guess={guess} />
            </div>

            <div style={{ width: "100%", margin: "20px 0 10px 0" }}>
              <input
                type="range"
                min={0}
                max={359}
                value={guess}
                onChange={(e) => setGuess(parseInt(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>

            <button
              onClick={submit}
              className="play-btn"
              style={{ marginTop: "16px", background: "var(--accent-angle-text)", color: "#fff", width: "100%" }}
            >
              {language === "ru" ? "Готов" : "Ready"}
            </button>
          </div>
        </main>
      )}

      {phase === "result" && (
        <main style={styles.gameMain}>
          <div className="card card-angle" style={{ padding: "48px", maxWidth: "640px", width: "100%", textAlign: "center" }}>
            <div style={{ ...styles.gradeBadge, ...styles[`grade_${grade?.tone}` as keyof typeof styles] }}>
              {grade?.label}
            </div>

            <div style={styles.resultScore}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "64px", color: "var(--accent-angle-text)" }}>
                {score}
              </span>
              <span style={styles.resultLabel}>{language === "ru" ? "очков за раунд" : "round pts"}</span>
            </div>

            {/* Difference / comparison view */}
            <div style={{ display: "flex", justifyContent: "center", margin: "24px 0" }}>
              <AngleDiagramResult target={target} guess={guess} />
            </div>

            <div style={{ padding: "12px 24px", background: "var(--bg-surface)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)", display: "inline-block", margin: "12px 0" }}>
              {language === "ru" ? "Загадано" : "Target"}: <strong>{target}°</strong> · {language === "ru" ? "Твой ответ" : "Your guess"}: <strong>{guess}°</strong> · {language === "ru" ? "Ошибка" : "Error"}: <strong>{error}°</strong>
            </div>

            <button
              onClick={next}
              className="play-btn"
              style={{ marginTop: "20px", background: "var(--accent-angle-text)", color: "#fff" }}
            >
              {round >= MAX_ROUNDS ? t.game.angle.finish : t.game.angle.next}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  introMain: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "48px var(--page-padding)",
    position: "relative",
    zIndex: 1,
  },
  introCard: {
    padding: "48px",
    maxWidth: "460px",
    width: "100%",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  cardIcon: {
    width: "72px",
    height: "72px",
    borderRadius: "var(--radius-lg)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  gameTitleText: {
    fontFamily: "var(--font-display)",
    fontSize: "32px",
    marginTop: "16px",
    marginBottom: "0",
  },
  introDesc: {
    fontFamily: "var(--font-body)",
    fontSize: "16px",
    color: "var(--text-secondary)",
    marginTop: "16px",
    lineHeight: 1.6,
  },
  rulesList: {
    display: "flex",
    justifyContent: "center",
    gap: "32px",
    marginTop: "24px",
  },
  ruleItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  ruleNumber: {
    fontFamily: "var(--font-heading)",
    fontWeight: 800,
    fontSize: "20px",
    color: "var(--text-primary)",
  },
  ruleText: {
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    color: "var(--text-tertiary)",
    marginTop: "4px",
  },
  gameMain: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "48px var(--page-padding)",
    position: "relative",
    zIndex: 1,
  },
  angleBoxInteractive: {
    width: `${SIZE}px`,
    height: `${SIZE}px`,
    borderRadius: "var(--radius-xl)",
    background: "var(--bg-surface)",
    border: "2px solid var(--border-medium)",
    boxShadow: "var(--shadow-card)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "grab",
    touchAction: "none",
  },
  resultScore: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginTop: "8px",
  },
  resultLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "14px",
    color: "var(--text-secondary)",
    marginTop: "4px",
  },
  gradeBadge: {
    fontFamily: "var(--font-body)",
    fontWeight: 700,
    fontSize: "13px",
    padding: "6px 16px",
    borderRadius: "var(--radius-full)",
    letterSpacing: "0.02em",
    display: "inline-block",
  },
  grade_success: {
    background: "#E8F5EF",
    color: "#2A8A5C",
  },
  grade_warning: {
    background: "#FCEDE3",
    color: "#B86A1F",
  },
  grade_danger: {
    background: "#FBEDF1",
    color: "#B8546B",
  },
};
