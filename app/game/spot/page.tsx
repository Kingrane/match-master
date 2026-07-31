"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ScanEye, ArrowLeft, Sparkles, MousePointerClick, Zap } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";
import type { CSSProperties } from "react";

type Phase = "intro" | "play" | "feedback" | "result" | "final";
type Outcome = "correct" | "wrong" | "timeout";

const MAX_ROUNDS = 5;
const ROUND_TIME_MS = 5000;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0")).join("");

interface Square {
  id: number;
  bg: string;
}

function makeBaseColor(): { r: number; g: number; b: number } {
  return {
    r: 70 + Math.floor(Math.random() * 150),
    g: 70 + Math.floor(Math.random() * 150),
    b: 70 + Math.floor(Math.random() * 150),
  };
}

// one channel shifts very slightly — hard to spot at a glance
function makeOddColor(c: { r: number; g: number; b: number }): { r: number; g: number; b: number } {
  const delta = 4 + Math.floor(Math.random() * 5);
  const channel = (["r", "g", "b"] as const)[Math.floor(Math.random() * 3)];
  const out = { ...c };
  out[channel] = clamp(out[channel] + (Math.random() < 0.5 ? delta : -delta), 0, 255);
  return out;
}

export default function SpotGame() {
  const { saveScore } = useProfile();
  const { t, language } = useLanguage();

  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [squares, setSquares] = useState<Square[]>([]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome>("correct");
  const [elapsed, setElapsed] = useState(0);
  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [roundTimes, setRoundTimes] = useState<number[]>([]);

  const startTimeRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goToMain = () => { window.location.href = "/"; };

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const startRound = () => {
    clearTimers();
    const base = makeBaseColor();
    const odd = makeOddColor(base);
    const baseHex = rgbToHex(base.r, base.g, base.b);
    const oddHex = rgbToHex(odd.r, odd.g, odd.b);
    const oddIdx = Math.floor(Math.random() * 4);
    const sq: Square[] = [];
    for (let i = 0; i < 4; i++) {
      sq.push({ id: i, bg: i === oddIdx ? oddHex : baseHex });
    }
    setSquares(sq);
    setCorrectIndex(oddIdx);
    setWrongIndex(null);
    setScore(0);
    setElapsed(0);
    setPhase("play");

    const start = Date.now();
    startTimeRef.current = start;
    intervalRef.current = setInterval(() => {
      const ms = Date.now() - start;
      setElapsed(ms);
      if (ms >= ROUND_TIME_MS) {
        clearTimers();
        setOutcome("timeout");
        setScore(-5);
        setTotalScore(s => s - 5);
        setRoundScores(s => [...s, -5]);
        setRoundTimes(s => [...s, ROUND_TIME_MS]);
        setPhase("feedback");
        feedbackTimerRef.current = setTimeout(() => setPhase("result"), 1000);
      }
    }, 50);
  };

  const startGame = () => {
    setRound(1);
    setTotalScore(0);
    setRoundScores([]);
    setRoundTimes([]);
    startRound();
  };

  const handleClick = useCallback((i: number) => {
    if (phase !== "play") return;
    const ms = Date.now() - startTimeRef.current;
    clearTimers();
    setElapsed(ms);

    const isCorrect = i === correctIndex;
    const roundScore = isCorrect ? Math.max(1, Math.round(1000 - ms)) : -5;
    setScore(roundScore);
    setTotalScore(s => s + roundScore);
    setRoundScores(s => [...s, roundScore]);
    setRoundTimes(s => [...s, ms]);
    setOutcome(isCorrect ? "correct" : "wrong");
    if (!isCorrect) setWrongIndex(i);
    setPhase("feedback");
    feedbackTimerRef.current = setTimeout(() => setPhase("result"), 1000);
  }, [phase, correctIndex, clearTimers]);

  const nextRound = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("spot", totalScore);
      setPhase("final");
      return;
    }
    setRound(r => r + 1);
    startRound();
  };

  const formatTime = (ms: number) => (Math.max(0, ms) / 1000).toFixed(1);
  const timeLeft = Math.max(0, ROUND_TIME_MS - elapsed);
  const pct = (timeLeft / ROUND_TIME_MS) * 100;

  const tr = t.game.spot;
  const ru = language === "ru";

  if (phase === "intro") {
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title="glazik game" lang={language} />
        <main style={styles.introMain}>
          <div style={styles.introCard}>
            <div style={styles.introGlow} />
            <div style={{ ...styles.cardIcon, background: "var(--accent-spot-bg)" }}>
              <ScanEye size={36} style={{ color: "var(--accent-spot)" }} />
            </div>
            <h1 style={styles.gameTitleText}>{tr.title}</h1>
            <p style={styles.introDesc}>
              {ru
                ? "На экране 4 квадрата вплотную друг к другу. Один из них отличается совсем чуть-чуть. Найди его как можно быстрее. Промах или тайм-аут — минус 5 очков."
                : "4 squares pressed together on screen. One of them is slightly different. Find it as fast as you can. A miss or a timeout — minus 5 points."}
            </p>

            <div style={styles.steps}>
              <Step n={1} icon={<ScanEye size={18} />} label={ru ? "найди" : "spot"} />
              <Step n={2} icon={<MousePointerClick size={18} />} label={ru ? "нажми" : "tap"} />
              <Step n={3} icon={<Zap size={18} />} label={ru ? "быстрее" : "faster"} />
            </div>

            <div style={styles.rulesList}>
              <Rule n="5" label={ru ? "раундов" : "rounds"} />
              <Rule n="5c" label={ru ? "таймер" : "timer"} />
              <Rule n="1000" label={ru ? "макс очков" : "max pts"} />
              <Rule n="−5" label={ru ? "промах" : "miss"} />
            </div>

            <button onClick={startGame} style={styles.playBtn}>
              <Sparkles size={18} style={{ marginRight: 8, verticalAlign: -3 }} />
              {ru ? "начать игру" : "start game"}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "play" || phase === "feedback") {
    const isFeedback = phase === "feedback";
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title={`${tr.round} ${round}/${MAX_ROUNDS}`} score={totalScore} lang={language} />
        <main style={styles.gameMain}>
          {isFeedback ? (
            <div style={{ ...styles.feedbackBadge, ...(outcome === "correct" ? styles.feedbackGood : styles.feedbackBad) }}>
              {outcome === "correct" ? `+${score}` : outcome === "wrong" ? tr.wrong : tr.timeUp}
            </div>
          ) : (
            <p style={styles.phaseHint}>{tr.find}</p>
          )}

          <div style={styles.timerBox}>
            <div style={styles.timerTrack}>
              <div style={{ ...styles.timerFill, width: `${pct}%` }} />
            </div>
            <span style={styles.timerValue}>{formatTime(timeLeft)}c</span>
          </div>

          <div style={styles.grid}>
            {squares.map((s, i) => {
              const isCorrect = i === correctIndex;
              const isWrong = i === wrongIndex;
              const dim = isFeedback && !isCorrect;
              return (
                <button
                  key={s.id}
                  onClick={() => handleClick(i)}
                  disabled={isFeedback}
                  aria-label={ru ? `квадрат ${i + 1}` : `square ${i + 1}`}
                  style={{
                    ...styles.tile,
                    background: s.bg,
                    opacity: dim ? 0.35 : 1,
                    ...(isFeedback && isCorrect ? styles.tileCorrect : {}),
                    ...(isFeedback && isWrong ? styles.tileWrong : {}),
                  }}
                />
              );
            })}
          </div>

          <p style={styles.tapHint}>
            {ru ? "нажми на отличающийся квадрат" : "tap the different square"}
          </p>
        </main>
      </div>
    );
  }

  if (phase === "final") {
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title={ru ? "результаты" : "results"} lang={language} />
        <main style={styles.gameMain}>
          <div style={styles.resultCard}>
            <div style={styles.resultHero}>
              <div style={styles.resultScore}>{totalScore}</div>
              <div style={styles.resultLabel}>{ru ? "очков всего" : "total pts"}</div>
            </div>

            <div style={styles.roundList}>
              {roundScores.map((s, i) => (
                <div key={i} style={styles.roundRow}>
                  <span style={styles.roundNum}>
                    {ru ? `раунд ${i + 1}` : `round ${i + 1}`}
                    <span style={styles.roundTime}>
                      {roundTimes[i] >= ROUND_TIME_MS
                        ? ru ? "тайм-аут" : "timeout"
                        : `${formatTime(roundTimes[i])}c`}
                    </span>
                  </span>
                  <span style={s >= 0 ? styles.roundScoreGood : styles.roundScoreBad}>
                    {s >= 0 ? `+${s}` : s}
                  </span>
                </div>
              ))}
            </div>

            <div style={styles.finalButtons}>
              <button onClick={startGame} style={styles.playAgainBtn}>
                {ru ? "играть снова" : "play again"}
              </button>
              <button onClick={goToMain} style={styles.menuBtn}>
                {ru ? "в меню" : "menu"}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // result
  const verdict = outcome === "correct" ? tr.correct : outcome === "wrong" ? tr.wrong : tr.timeUp;

  return (
    <div style={styles.container}>
      <TopBar onBack={goToMain} title={ru ? "результат раунда" : "round result"} lang={language} />
      <main style={styles.gameMain}>
        <div style={styles.resultCard}>
          <div style={styles.resultHero}>
            <div style={styles.resultScore}>{score}</div>
            <div style={styles.resultLabel}>{ru ? "очков" : "pts"}</div>
            <div style={{ ...styles.resultVerdict, ...(outcome === "correct" ? styles.verdictGood : styles.verdictBad) }}>
              {verdict}
            </div>
          </div>

          <div style={styles.scoreHint}>
            {outcome === "correct"
              ? ru
                ? `1000 − время (${formatTime(elapsed)}c) · минимум 1`
                : `1000 − time (${formatTime(elapsed)}c) · min 1`
              : ru
                ? "промах или тайм-аут — минус 5"
                : "miss or timeout — minus 5"}
          </div>

          <div style={styles.totalScore}>
            {tr.total} <strong>{totalScore}</strong> {ru ? "очков" : "pts"}
          </div>

          <button onClick={nextRound} style={styles.nextBtn}>
            {round >= MAX_ROUNDS ? tr.finish : tr.next} →
          </button>
        </div>
      </main>
    </div>
  );
}

/* ---------- tiny components ---------- */

function TopBar({
  onBack, title, score, lang,
}: {
  onBack: () => void;
  title: string;
  score?: number;
  lang: "ru" | "en";
}) {
  return (
    <header style={styles.topBar}>
      <button onClick={onBack} style={styles.backBtn} aria-label="back">
        <ArrowLeft size={20} />
      </button>
      <div style={styles.gameTitle}>{title}</div>
      {typeof score === "number" ? (
        <div style={styles.scoreDisplay}>
          {score} {(lang === "ru" ? "очков" : "pts")}
        </div>
      ) : (
        <div style={{ width: 40 }} />
      )}
    </header>
  );
}

function Step({ n, icon, label }: { n: number; icon: React.ReactNode; label: string }) {
  return (
    <div style={styles.step}>
      <div style={styles.stepNum}>{n}</div>
      <div style={styles.stepIcon}>{icon}</div>
      <div style={styles.stepLabel}>{label}</div>
    </div>
  );
}

function Rule({ n, label }: { n: string; label: string }) {
  return (
    <div style={styles.ruleItem}>
      <span style={styles.ruleNumber}>{n}</span>
      <span style={styles.ruleLabel}>{label}</span>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  /* ---------- layout ---------- */
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    background: "var(--bg-app)",
  },
  topBar: {
    height: 64,
    padding: "0 20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: "var(--radius-md)",
    border: "1px solid var(--border-subtle)",
    background: "var(--bg-surface)",
    color: "var(--text-secondary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    backdropFilter: "blur(8px)",
  },
  gameTitle: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: 16,
    color: "var(--text-primary)",
    letterSpacing: "-0.01em",
  },
  scoreDisplay: {
    fontFamily: "var(--font-body)",
    fontWeight: 500,
    fontSize: 14,
    color: "var(--text-secondary)",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    padding: "6px 12px",
    borderRadius: 999,
    minWidth: 80,
    textAlign: "center",
  },

  /* ---------- intro ---------- */
  introMain: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px 20px",
  },
  introCard: {
    position: "relative",
    overflow: "hidden",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 24,
    padding: "40px 36px",
    maxWidth: 460,
    width: "100%",
    boxShadow: "var(--shadow-elevated)",
    textAlign: "center",
  },
  introGlow: {
    position: "absolute",
    inset: -120,
    background:
      "radial-gradient(closest-side, var(--accent-spot-bg), transparent 70%)",
    opacity: 0.8,
    pointerEvents: "none",
  },
  cardIcon: {
    position: "relative",
    width: 64,
    height: 64,
    borderRadius: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto",
    boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
  },
  gameTitleText: {
    position: "relative",
    fontFamily: "var(--font-display)",
    fontSize: "var(--text-2xl)",
    color: "var(--text-primary)",
    marginTop: 16,
    letterSpacing: "-0.02em",
  },
  introDesc: {
    position: "relative",
    fontFamily: "var(--font-body)",
    fontSize: 14.5,
    color: "var(--text-secondary)",
    marginTop: 12,
    lineHeight: 1.6,
  },
  steps: {
    position: "relative",
    display: "flex",
    justifyContent: "center",
    gap: 18,
    marginTop: 22,
  },
  step: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6,
    minWidth: 70,
  },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 999,
    background: "var(--accent-spot-bg)",
    color: "var(--accent-spot)",
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: 13,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  stepIcon: {
    color: "var(--text-secondary)",
  },
  stepLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 12,
    color: "var(--text-tertiary)",
  },
  rulesList: {
    position: "relative",
    display: "flex",
    justifyContent: "center",
    gap: 24,
    marginTop: 22,
    paddingTop: 18,
    borderTop: "1px dashed var(--border-subtle)",
  },
  ruleItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  ruleNumber: {
    fontFamily: "var(--font-display)",
    fontWeight: 600,
    fontSize: 18,
    color: "var(--text-primary)",
  },
  ruleLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 11.5,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  playBtn: {
    position: "relative",
    marginTop: 24,
    padding: "13px 28px",
    background: "var(--accent-spot)",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(168,85,247,0.28)",
    display: "inline-flex",
    alignItems: "center",
  },

  /* ---------- play ---------- */
  gameMain: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px 20px",
  },
  phaseHint: {
    fontFamily: "var(--font-heading)",
    fontWeight: 500,
    fontSize: 16,
    color: "var(--text-primary)",
    marginBottom: 16,
  },
  feedbackBadge: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: 20,
    padding: "8px 20px",
    borderRadius: 999,
    marginBottom: 16,
    animation: "countPulse 300ms var(--ease-out)",
  },
  feedbackGood: {
    background: "#E8F5EF",
    color: "var(--success)",
  },
  feedbackBad: {
    background: "#FBEDF1",
    color: "var(--danger)",
  },
  timerBox: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    width: "100%",
    maxWidth: 420,
    marginBottom: 16,
  },
  timerTrack: {
    flex: 1,
    height: 8,
    background: "var(--border-subtle)",
    borderRadius: 999,
    overflow: "hidden",
  },
  timerFill: {
    height: "100%",
    background: "var(--accent-spot)",
    borderRadius: 999,
    transition: "width 0.05s linear",
  },
  timerValue: {
    fontFamily: "var(--font-display)",
    fontSize: 20,
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
    minWidth: 56,
    textAlign: "right",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 0,
    width: "100%",
    maxWidth: 440,
    aspectRatio: "1 / 1",
    overflow: "hidden",
    boxShadow: "0 14px 44px rgba(0,0,0,0.10)",
  },
  tile: {
    border: "none",
    borderRadius: 0,
    padding: 0,
    margin: 0,
    cursor: "pointer",
    transition: "opacity 200ms var(--ease-out), filter 150ms var(--ease-out)",
    WebkitTapHighlightColor: "transparent",
  },
  tileCorrect: {
    outline: "3px solid var(--success)",
    outlineOffset: "-1px",
    zIndex: 2,
  },
  tileWrong: {
    outline: "3px solid var(--danger)",
    outlineOffset: "-1px",
    zIndex: 2,
  },
  tapHint: {
    marginTop: 16,
    fontFamily: "var(--font-body)",
    fontSize: 12,
    color: "var(--text-tertiary)",
    letterSpacing: "0.04em",
  },

  /* ---------- result ---------- */
  resultCard: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 24,
    padding: "36px 32px",
    maxWidth: 480,
    width: "100%",
    boxShadow: "var(--shadow-elevated)",
    textAlign: "center",
  },
  resultHero: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  resultScore: {
    fontFamily: "var(--font-display)",
    fontSize: 64,
    color: "var(--text-primary)",
    lineHeight: 1,
    letterSpacing: "-0.03em",
  },
  resultLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 13,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  resultVerdict: {
    marginTop: 8,
    fontFamily: "var(--font-heading)",
    fontSize: 14,
    padding: "4px 12px",
    borderRadius: 999,
  },
  verdictGood: {
    background: "#E8F5EF",
    color: "var(--success)",
  },
  verdictBad: {
    background: "#FBEDF1",
    color: "var(--danger)",
  },
  totalScore: {
    marginTop: 24,
    padding: "12px 16px",
    background: "var(--bg-overlay)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontSize: 14,
    color: "var(--text-secondary)",
  },
  scoreHint: {
    marginTop: 12,
    fontFamily: "var(--font-body)",
    fontSize: 12.5,
    color: "var(--text-tertiary)",
  },
  roundList: {
    marginTop: 24,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  roundRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 14px",
    background: "var(--bg-overlay)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 12,
    fontFamily: "var(--font-body)",
    fontSize: 14,
    color: "var(--text-secondary)",
  },
  roundNum: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  roundTime: {
    fontSize: 11.5,
    color: "var(--text-tertiary)",
    fontVariantNumeric: "tabular-nums",
  },
  roundScoreGood: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    color: "var(--success)",
  },
  roundScoreBad: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    color: "var(--danger)",
  },
  finalButtons: {
    display: "flex",
    gap: 12,
    marginTop: 24,
  },
  playAgainBtn: {
    flex: 1,
    padding: "13px 20px",
    background: "var(--accent-spot)",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(168,85,247,0.28)",
  },
  menuBtn: {
    flex: 1,
    padding: "13px 20px",
    background: "transparent",
    color: "var(--text-secondary)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
  },
  nextBtn: {
    marginTop: 20,
    padding: "13px 28px",
    background: "var(--accent-spot)",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(168,85,247,0.28)",
  },
};
