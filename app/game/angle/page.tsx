"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Triangle, ArrowLeft } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";

const SIZE = 360;
const CENTER = SIZE / 2;
const ARM = 150;
const RING_R = 160;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function arcPath(r: number, startDeg: number, endDeg: number) {
  const steps = Math.ceil(Math.abs(endDeg - startDeg) / 3);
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
  if (err >= 90) return 0;
  return Math.round(100 * Math.exp(-6 * err / 180));
}

function gradeFor(err: number): { label: string; tone: string } {
  if (err <= 2) return { label: "идеально", tone: "success" };
  if (err <= 5) return { label: "отлично", tone: "success" };
  if (err <= 12) return { label: "хорошо", tone: "warning" };
  if (err <= 25) return { label: "неплохо", tone: "warning" };
  if (err <= 50) return { label: "мимо", tone: "danger" };
  return { label: "далеко", tone: "danger" };
}

function AngleDiagram({
  target,
  guess,
  showTarget = false,
  showGuess = false,
}: {
  target: number;
  guess: number;
  showTarget?: boolean;
  showGuess?: boolean;
}) {
  const tEnd = polar(CENTER, CENTER, ARM, target);
  const gEnd = polar(CENTER, CENTER, ARM, guess);

  const ticks = [];
  for (let i = 0; i < 12; i++) {
    const deg = i * 30;
    const inner = polar(CENTER, CENTER, RING_R - 8, deg);
    const outer = polar(CENTER, CENTER, RING_R + (deg % 90 === 0 ? 6 : 0), deg);
    ticks.push(
      <line
        key={i}
        x1={inner.x} y1={inner.y}
        x2={outer.x} y2={outer.y}
        stroke="var(--border-medium)"
        strokeWidth={deg % 90 === 0 ? 1.5 : 1}
        opacity={deg % 90 === 0 ? 0.6 : 0.35}
      />
    );
  }

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
      <circle cx={CENTER} cy={CENTER} r={RING_R}
        fill="none" stroke="var(--border-light)" strokeWidth={1} />

      {ticks}

      <line
        x1={CENTER} y1={CENTER}
        x2={polar(CENTER, CENTER, ARM, 0).x}
        y2={polar(CENTER, CENTER, ARM, 0).y}
        stroke="var(--border-light)"
        strokeWidth={2}
        strokeLinecap="round"
      />

      {showTarget && (
        <path
          d={arcPath(60, 0, target)}
          fill="none" stroke="var(--accent-angle)"
          strokeWidth={2} opacity={0.5} strokeLinecap="round"
        />
      )}

      {showGuess && (
        <path
          d={arcPath(75, 0, guess)}
          fill="none" stroke="var(--accent-f1)"
          strokeWidth={2} opacity={0.55}
          strokeLinecap="round" strokeDasharray="3 3"
        />
      )}

      {showTarget && (
        <line
          x1={CENTER} y1={CENTER}
          x2={tEnd.x} y2={tEnd.y}
          stroke="var(--accent-angle)"
          strokeWidth={3} strokeLinecap="round"
        />
      )}

      {showGuess && (
        <line
          x1={CENTER} y1={CENTER}
          x2={gEnd.x} y2={gEnd.y}
          stroke="var(--accent-f1)"
          strokeWidth={3} strokeLinecap="round"
          strokeDasharray="6 5"
        />
      )}

      <circle cx={CENTER} cy={CENTER} r={5} fill="var(--text-primary)" />
      <circle cx={CENTER} cy={CENTER} r={2} fill="var(--bg-surface)" />
    </svg>
  );
}

function AngleDiagramGuess({
  guess,
}: {
  guess: number;
}) {
  const gEnd = polar(CENTER, CENTER, ARM, guess);
  const zeroEnd = polar(CENTER, CENTER, ARM, 0);

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
      <circle cx={CENTER} cy={CENTER} r={RING_R}
        fill="none" stroke="var(--border-light)" strokeWidth={1} />

      <circle cx={CENTER} cy={CENTER} r={5} fill="var(--text-primary)" />
      <circle cx={CENTER} cy={CENTER} r={2} fill="var(--bg-surface)" />

      <line
        x1={CENTER} y1={CENTER}
        x2={zeroEnd.x} y2={zeroEnd.y}
        stroke="var(--border-medium)"
        strokeWidth={2} strokeLinecap="round"
        strokeDasharray="6 5"
        opacity={0.5}
      />

      <text
        x={zeroEnd.x + 16}
        y={zeroEnd.y + 4}
        textAnchor="start"
        dominantBaseline="central"
        fontSize={12}
        fill="var(--text-tertiary)"
        fontFamily="var(--font-body)"
        opacity={0.6}
      >
        0°
      </text>

      <line
        x1={CENTER} y1={CENTER}
        x2={gEnd.x} y2={gEnd.y}
        stroke="var(--text-primary)"
        strokeWidth={3} strokeLinecap="round"
      />
    </svg>
  );
}

type Phase = "intro" | "show" | "guess" | "result";

export default function AngleGame() {
  const { saveScore } = useProfile();
  const { t, language } = useLanguage();
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(1);
  const [total, setTotal] = useState(0);
  const [target, setTarget] = useState(0);
  const [guess, setGuess] = useState(90);
  const [score, setScore] = useState(0);
  const [error, setError] = useState(0);
  const [grade, setGrade] = useState<{ label: string; tone: string } | null>(null);

  const svgRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const MAX_ROUNDS = 5;

  const goHome = () => (window.location.href = "/");

  const newAngle = () => setTarget(Math.floor(Math.random() * 360));

  const startGame = () => {
    setRound(1);
    setTotal(0);
    setGuess(90);
    newAngle();
    setPhase("show");
  };

  const readyToGuess = () => {
    setGuess(90);
    setPhase("guess");
  };

  const submit = () => {
    let diff = Math.abs(target - guess);
    if (diff > 180) diff = 360 - diff;
    const pts = scoreForError(diff);
    setError(diff);
    setScore(pts);
    setGrade(gradeFor(diff));
    setTotal(t => t + pts);
    setPhase("result");
  };

  const next = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("angle", total);
      goHome();
      return;
    }
    setRound(r => r + 1);
    newAngle();
    setGuess(90);
    setError(0);
    setGrade(null);
    setPhase("show");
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

  // keyboard
  const [phaseForKeys, setPhaseForKeys] = useState(false);
  // We use a ref-based approach to avoid stale closures
  const guessRef = useRef(guess);
  guessRef.current = guess;

  useEffect(() => {
    if (phase !== "guess") return;
    const onKey = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 1 : 5;
      if (e.key === "ArrowLeft") setGuess(g => (g - step + 360) % 360);
      if (e.key === "ArrowRight") setGuess(g => (g + step) % 360);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const Header = (
    <header style={styles.topBar}>
      <button onClick={goHome} className="icon-btn" style={styles.backBtn}>
        <ArrowLeft size={20} />
      </button>
      <div style={styles.gameTitle}>
        {phase !== "intro" && phase !== "result" && `${t.game.angle.round} ${round}/${MAX_ROUNDS}`}
        {phase === "result" && (language === "ru" ? "результат" : "result")}
      </div>
      <div style={styles.scoreDisplay}>
        {total} {language === "ru" ? "очков" : "pts"}
      </div>
    </header>
  );

  if (phase === "intro") {
    return (
      <div style={styles.container}>
        {Header}
        <main style={styles.introMain}>
          <div style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "#F0EDE5" }}>
              <Triangle size={36} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
            </div>
            <h1 style={styles.gameTitleText}>
              {t.game.angle.title}
            </h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "Тебе покажут угол в градусах. Запомни его и воссоздай на круге."
                : "An angle in degrees will be shown. Memorize it and recreate it on the circle."}
            </p>
            <div style={styles.rulesList}>
              <Rule n={String(MAX_ROUNDS)} label={language === "ru" ? "раундов" : "rounds"} />
              <Rule n={"0–359°"} label={language === "ru" ? "диапазон" : "range"} />
              <Rule n={"0–100"} label={language === "ru" ? "очков за раунд" : "pts per round"} />
            </div>
            <button onClick={startGame} style={styles.playBtn}>
              {language === "ru" ? "начать" : "start"}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "show") {
    return (
      <div style={styles.container}>
        {Header}
        <main style={styles.gameMain}>
          <p style={styles.phaseHint}>
            {language === "ru" ? "запомни этот угол" : "memorize this angle"}
          </p>

          <div style={styles.showCard}>
            <span style={styles.showAngle}>{target}°</span>
          </div>

          <button onClick={readyToGuess} style={styles.nextBtn}>
            {language === "ru" ? "готов" : "ready"} →
          </button>
        </main>
      </div>
    );
  }

  if (phase === "guess") {
    return (
      <div style={styles.container}>
        {Header}
        <main style={styles.gameMain}>
          <p style={styles.phaseHint}>
            {language === "ru" ? "воссоздай угол" : "recreate the angle"}
          </p>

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

          <p style={styles.hint}>
            {language === "ru"
              ? "тяни мышью • ← → (shift = точнее)"
              : "drag • ← → (shift = precise)"}
          </p>

          <button onClick={submit} style={styles.submitBtn}>
            {language === "ru" ? "проверить" : "check"} →
          </button>
        </main>
      </div>
    );
  }

  const targetEnd = polar(CENTER, CENTER, ARM, target);
  const guessEnd = polar(CENTER, CENTER, ARM, guess);

  return (
    <div style={styles.container}>
      {Header}
      <main style={styles.gameMain}>
        <div style={styles.resultCard}>
          <div style={{ ...styles.gradeBadge, ...styles[`grade_${grade?.tone}` as keyof typeof styles] }}>
            {grade?.label}
          </div>

          <div style={styles.resultScore}>
            <span style={styles.resultScoreValue}>{score}</span>
            <span style={styles.resultLabel}>
              {language === "ru" ? "очков" : "points"}
            </span>
          </div>

          <div style={styles.resultAngles}>
            <div style={styles.resultAngleCard}>
              <div style={styles.resultAngleLabel}>
                {language === "ru" ? "было" : "target"}
              </div>
              <AngleDiagram target={target} guess={0} showTarget />
              <div style={styles.resultAngleValue}>{target}°</div>
            </div>
            <div style={styles.resultAngleCard}>
              <div style={styles.resultAngleLabel}>
                {language === "ru" ? "получилось" : "yours"}
              </div>
              <AngleDiagram target={target} guess={guess} showTarget showGuess />
              <div style={styles.resultAngleValue}>{guess}°</div>
            </div>
          </div>

          <div style={styles.errorDisplay}>
            <span style={styles.errorLabel}>
              {language === "ru" ? "ошибка" : "error"}
            </span>
            <span style={styles.errorValue}>{error}°</span>
          </div>

          <div style={styles.totalScore}>
            {language === "ru" ? "всего" : "total"}: <strong>{total}</strong>
          </div>

          <button onClick={next} style={styles.nextBtn}>
            {round >= MAX_ROUNDS
              ? (language === "ru" ? "закончить" : "finish")
              : (language === "ru" ? "дальше" : "next")} →
          </button>
        </div>
      </main>
    </div>
  );
}

function Rule({ n, label }: { n: string; label: string }) {
  return (
    <div style={styles.ruleItem}>
      <span style={styles.ruleNumber}>{n}</span>
      <span style={styles.ruleText}>{label}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { minHeight: "100vh", display: "flex", flexDirection: "column" },

  topBar: {
    height: "64px", padding: "0 24px",
    display: "flex", alignItems: "center",
    justifyContent: "space-between",
  },

  backBtn: {
    width: "40px", height: "40px",
    borderRadius: "var(--radius-md)",
    border: "1px solid var(--border-subtle)",
    background: "transparent",
    color: "var(--text-secondary)",
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer",
  },

  gameTitle: {
    fontFamily: "var(--font-heading)", fontWeight: 600,
    fontSize: "15px", color: "var(--text-primary)",
    letterSpacing: "-0.01em",
  },

  scoreDisplay: {
    fontFamily: "var(--font-body)", fontWeight: 500,
    fontSize: "14px", color: "var(--text-secondary)",
    minWidth: "80px", textAlign: "right",
    fontVariantNumeric: "tabular-nums",
  },

  introMain: {
    flex: 1, display: "flex", alignItems: "center",
    justifyContent: "center", padding: "40px 24px",
  },

  introCard: {
    background: "var(--bg-surface)", border: "1px solid var(--border-subtle)",
    borderRadius: "20px", padding: "48px 40px",
    maxWidth: "420px", width: "100%",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06)", textAlign: "center",
  },

  cardIcon: {
    width: "64px", height: "64px", borderRadius: "14px",
    display: "flex", alignItems: "center", justifyContent: "center",
    margin: "0 auto",
  },

  gameTitleText: {
    fontFamily: "var(--font-heading)", fontSize: "28px",
    fontWeight: 600, marginTop: "20px",
    letterSpacing: "-0.02em", color: "var(--text-primary)",
  },

  introDesc: {
    fontFamily: "var(--font-body)", fontSize: "15px",
    color: "var(--text-secondary)", marginTop: "16px", lineHeight: 1.6,
  },

  rulesList: {
    display: "flex", justifyContent: "center",
    gap: "32px", marginTop: "28px", flexWrap: "wrap",
  },

  ruleItem: {
    display: "flex", flexDirection: "column",
    alignItems: "center", gap: "4px",
  },

  ruleNumber: {
    fontFamily: "var(--font-heading)", fontWeight: 600,
    fontSize: "18px", color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
  },

  ruleText: {
    fontFamily: "var(--font-body)", fontSize: "12px",
    color: "var(--text-tertiary)",
  },

  playBtn: {
    marginTop: "32px", padding: "14px 36px",
    background: "var(--text-primary)", color: "var(--text-inverse)",
    border: "none", borderRadius: "10px",
    fontFamily: "var(--font-body)", fontWeight: 500,
    fontSize: "15px", cursor: "pointer",
  },

  gameMain: {
    flex: 1, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    padding: "40px 24px", gap: "20px",
  },

  phaseHint: {
    fontFamily: "var(--font-body)", fontSize: "14px",
    color: "var(--text-tertiary)",
    textTransform: "uppercase", letterSpacing: "0.12em",
    marginBottom: "8px",
  },

  showCard: {
    borderRadius: "20px",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06)",
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: "40px",
    minWidth: "200px",
  },

  showAngle: {
    fontFamily: "var(--font-heading)",
    fontSize: "96px",
    fontWeight: 600,
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.04em",
    lineHeight: 1,
  },

  angleBoxInteractive: {
    width: `${SIZE}px`, height: `${SIZE}px`,
    borderRadius: "20px",
    background: "var(--bg-surface)",
    border: "1.5px solid var(--text-primary)",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06)",
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "grab",
    touchAction: "none",
  },

  hint: {
    fontFamily: "var(--font-body)", fontSize: "12px",
    color: "var(--text-tertiary)", letterSpacing: "0.02em",
  },

  submitBtn: {
    padding: "14px 36px",
    background: "var(--text-primary)", color: "var(--text-inverse)",
    border: "none", borderRadius: "10px",
    fontFamily: "var(--font-body)", fontWeight: 500,
    fontSize: "15px", cursor: "pointer",
    marginTop: "8px",
  },

  resultCard: {
    background: "var(--bg-surface)", border: "1px solid var(--border-subtle)",
    borderRadius: "20px", padding: "40px 32px",
    maxWidth: "720px", width: "100%",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06)",
    textAlign: "center",
    display: "flex", flexDirection: "column",
    alignItems: "center", gap: "20px",
  },

  gradeBadge: {
    fontFamily: "var(--font-body)", fontWeight: 500,
    fontSize: "13px", padding: "6px 16px",
    borderRadius: "999px",
    textTransform: "lowercase", letterSpacing: "0.02em",
  },

  grade_success: { background: "#E8F5EF", color: "#2A8A5C" },
  grade_warning: { background: "#FCEDE3", color: "#B86A1F" },
  grade_danger: { background: "#FBEDF1", color: "#B8546B" },

  resultScore: {
    display: "flex", flexDirection: "column",
    alignItems: "center", marginTop: "8px",
  },

  resultScoreValue: {
    fontFamily: "var(--font-heading)", fontSize: "72px",
    fontWeight: 600, color: "var(--text-primary)",
    lineHeight: 1, letterSpacing: "-0.04em",
    fontVariantNumeric: "tabular-nums",
  },

  resultLabel: {
    fontFamily: "var(--font-body)", fontSize: "13px",
    color: "var(--text-tertiary)", marginTop: "4px",
  },

  resultAngles: {
    display: "flex", gap: "24px",
    justifyContent: "center", flexWrap: "wrap",
    marginTop: "8px",
  },

  resultAngleCard: {
    display: "flex", flexDirection: "column",
    alignItems: "center", gap: "8px",
  },

  resultAngleLabel: {
    fontFamily: "var(--font-body)", fontSize: "12px",
    color: "var(--text-tertiary)",
    textTransform: "uppercase", letterSpacing: "0.1em",
  },

  resultAngleValue: {
    fontFamily: "var(--font-heading)", fontWeight: 600,
    fontSize: "18px", color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
  },

  errorDisplay: {
    display: "inline-flex", alignItems: "center",
    gap: "12px", padding: "8px 20px",
    background: "var(--bg-overlay)", borderRadius: "10px",
    marginTop: "4px",
  },

  errorLabel: {
    fontFamily: "var(--font-body)", fontSize: "13px",
    color: "var(--text-secondary)",
  },

  errorValue: {
    fontFamily: "var(--font-heading)", fontWeight: 600,
    fontSize: "20px", color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
  },

  totalScore: {
    fontFamily: "var(--font-body)", fontSize: "14px",
    color: "var(--text-secondary)", marginTop: "4px",
  },

  nextBtn: {
    padding: "14px 36px",
    background: "var(--text-primary)", color: "var(--text-inverse)",
    border: "none", borderRadius: "10px",
    fontFamily: "var(--font-body)", fontWeight: 500,
    fontSize: "15px", cursor: "pointer",
    marginTop: "8px",
  },
};
