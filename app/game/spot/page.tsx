"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ScanEye } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";
import { Header } from "../../components/Header";

type Phase = "intro" | "play" | "feedback" | "result" | "final";
type Outcome = "correct" | "wrong" | "timeout";

const MAX_ROUNDS = 5;
const ROUND_TIME_MS = 5000;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0")).join("");

interface Square {
  id: number;
  bg: string;
}

function makeBaseColor(): { r: number; g: number; b: number } {
  return {
    r: 90 + Math.floor(Math.random() * 110),
    g: 90 + Math.floor(Math.random() * 110),
    b: 90 + Math.floor(Math.random() * 110),
  };
}

function makeOddColor(c: { r: number; g: number; b: number }): { r: number; g: number; b: number } {
  const delta = 6 + Math.floor(Math.random() * 5);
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

  const goHome = () => {
    window.location.href = "/";
  };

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
        setScore(0);
        setTotalScore((s) => s);
        setRoundScores((s) => [...s, 0]);
        setRoundTimes((s) => [...s, ROUND_TIME_MS]);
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

  const handleClick = useCallback(
    (i: number) => {
      if (phase !== "play") return;
      const ms = Date.now() - startTimeRef.current;
      clearTimers();
      setElapsed(ms);

      const isCorrect = i === correctIndex;
      // Predictable scoring: 100 points max, dropping by 2 pts per 100ms speed, min 10 for correct, 0 for wrong
      const roundScore = isCorrect ? Math.max(10, Math.round(100 - ms / 50)) : 0;

      setScore(roundScore);
      setTotalScore((s) => s + roundScore);
      setRoundScores((s) => [...s, roundScore]);
      setRoundTimes((s) => [...s, ms]);
      setOutcome(isCorrect ? "correct" : "wrong");
      if (!isCorrect) setWrongIndex(i);
      setPhase("feedback");
      feedbackTimerRef.current = setTimeout(() => setPhase("result"), 1000);
    },
    [phase, correctIndex, clearTimers]
  );

  const nextRound = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("spot", totalScore);
      setPhase("final");
      return;
    }
    setRound((r) => r + 1);
    startRound();
  };

  const formatTime = (ms: number) => (Math.max(0, ms) / 1000).toFixed(1);
  const timeLeft = Math.max(0, ROUND_TIME_MS - elapsed);
  const pct = (timeLeft / ROUND_TIME_MS) * 100;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header showBack gameTitle={`${t.game.spot.title} (${round}/${MAX_ROUNDS})`} />

      {phase === "intro" && (
        <main style={styles.introMain}>
          <div className="card card-spot" style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "var(--bg-surface)" }}>
              <ScanEye size={40} style={{ color: "var(--accent-spot-text)" }} />
            </div>
            <h1 style={{ ...styles.gameTitleText, color: "var(--accent-spot-text)" }}>
              {t.game.spot.title}
            </h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "На экране 4 квадрата вплотную друг к другу. Один из них отличается совсем чуть-чуть. Найди его как можно быстрее."
                : "4 squares placed tightly together. One is slightly different. Spot it as fast as you can."}
            </p>

            <div style={styles.rulesList}>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>5</span>
                <span style={styles.ruleText}>{language === "ru" ? "раундов" : "rounds"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>5 сек</span>
                <span style={styles.ruleText}>{language === "ru" ? "таймер" : "timer"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>100</span>
                <span style={styles.ruleText}>{language === "ru" ? "макс очков/раунд" : "max pts/round"}</span>
              </div>
            </div>

            <button
              onClick={startGame}
              className="play-btn"
              style={{ marginTop: "32px", background: "var(--accent-spot-text)", color: "#fff" }}
            >
              {language === "ru" ? "Начать игру" : "Start game"}
            </button>
          </div>
        </main>
      )}

      {(phase === "play" || phase === "feedback") && (
        <main style={styles.gameMain}>
          <div className="card card-spot" style={{ padding: "40px", maxWidth: "500px", width: "100%", textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "18px", marginBottom: "16px" }}>
              {t.game.spot.find}
            </p>

            {/* Timer 5s + Bar */}
            <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
              <div style={{ flex: 1, height: "8px", background: "var(--border-medium)", borderRadius: "999px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: "var(--accent-spot-text)", transition: "width 0.05s linear" }} />
              </div>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "24px", minWidth: "50px" }}>{formatTime(timeLeft)}c</span>
            </div>

            {/* 4 squares flush together with ZERO gap, NO borders, NO hover effects */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0, width: "100%", aspectRatio: "1/1", borderRadius: "var(--radius-xl)", overflow: "hidden" }}>
              {squares.map((s, i) => {
                const isCorrect = i === correctIndex;
                const isWrong = i === wrongIndex;
                const dim = phase === "feedback" && !isCorrect;
                return (
                  <button
                    key={s.id}
                    onClick={() => handleClick(i)}
                    disabled={phase === "feedback"}
                    style={{
                      background: s.bg,
                      border: "none",
                      outline: "none",
                      padding: 0,
                      margin: 0,
                      boxShadow: phase === "feedback" && isCorrect ? "inset 0 0 0 6px #10B981" : phase === "feedback" && isWrong ? "inset 0 0 0 6px #EF4444" : "none",
                      opacity: dim ? 0.35 : 1,
                      cursor: phase === "feedback" ? "default" : "pointer",
                      // Prevent any hover borders or scale shifts
                      transform: "none",
                      transition: "opacity 0.2s ease",
                    }}
                  />
                );
              })}
            </div>
          </div>
        </main>
      )}

      {phase === "result" && (
        <main style={styles.gameMain}>
          <div className="card card-spot" style={{ padding: "48px", maxWidth: "440px", width: "100%", textAlign: "center" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "64px", color: "var(--accent-spot-text)" }}>
              {score}
            </span>
            <span style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--text-secondary)" }}>
              {outcome === "correct"
                ? (language === "ru" ? `отлично! (${(elapsed / 1000).toFixed(2)}c)` : `great! (${(elapsed / 1000).toFixed(2)}s)`)
                : (language === "ru" ? "промах или время вышло (0 очков)" : "miss or timeout (0 pts)")}
            </span>

            <div style={{ marginTop: "24px", padding: "12px 24px", background: "var(--bg-surface)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-subtle)" }}>
              {language === "ru" ? "Всего очков" : "Total"}: <strong>{totalScore}</strong>
            </div>

            <button
              onClick={nextRound}
              className="play-btn"
              style={{ marginTop: "24px", background: "var(--accent-spot-text)", color: "#fff" }}
            >
              {round >= MAX_ROUNDS ? t.game.spot.finish : t.game.spot.next}
            </button>
          </div>
        </main>
      )}

      {phase === "final" && (
        <main style={styles.gameMain}>
          <div className="card card-spot" style={{ padding: "48px", maxWidth: "480px", width: "100%", textAlign: "center" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "64px", color: "var(--accent-spot-text)" }}>
              {totalScore}
            </span>
            <span style={{ fontFamily: "var(--font-body)", fontSize: "16px", color: "var(--text-secondary)" }}>
              {language === "ru" ? "Итоговые очки за 5 раундов" : "Total score for 5 rounds"}
            </span>

            <button
              onClick={goHome}
              className="play-btn"
              style={{ marginTop: "32px", background: "var(--accent-spot-text)", color: "#fff" }}
            >
              {language === "ru" ? "В меню" : "Back to menu"}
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
};
