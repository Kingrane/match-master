"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Zap, ArrowLeft } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";

type Phase = "intro" | "lights" | "ready" | "go" | "result";

const MAX_ROUNDS = 5;

// === SCORING (F1-style reaction time) ===
// ~200ms = топ пилот, ~400ms = средний, ~600ms+ = плохо
function scoreForReaction(ms: number): number {
  if (ms <= 150) return 1000;
  if (ms >= 800) return 0;
  // линейный спад: 1000 при 150ms, 0 при 800ms
  const t = (ms - 150) / (800 - 150);
  return Math.round(1000 * (1 - t));
}

function gradeForReaction(ms: number, falseStart: boolean): { label: string; tone: "success" | "warning" | "danger" } {
  if (falseStart) return { label: "фальстарт", tone: "danger" };
  if (ms <= 200) return { label: "реакция гонщика", tone: "success" };
  if (ms <= 280) return { label: "отлично", tone: "success" };
  if (ms <= 380) return { label: "хорошо", tone: "warning" };
  if (ms <= 500) return { label: "средне", tone: "warning" };
  return { label: "медленно", tone: "danger" };
}

export default function F1Game() {
  const { saveScore } = useProfile();
  const { t, language } = useLanguage();
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(1);
  const [total, setTotal] = useState(0);
  const [score, setScore] = useState(0);
  const [reaction, setReaction] = useState<number | null>(null);
  const [falseStart, setFalseStart] = useState(false);
  const [lightsOn, setLightsOn] = useState(0);
  const [lightsReady, setLightsReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [missed, setMissed] = useState(false);

  const startTimeRef = useRef(0);
  const lightTimerRef = useRef<NodeJS.Timeout | null>(null);
  const goTimerRef = useRef<NodeJS.Timeout | null>(null);
  const elapsedIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const goHome = () => (window.location.href = "/");

  const clearAllTimers = useCallback(() => {
    if (lightTimerRef.current) {
      clearTimeout(lightTimerRef.current);
      lightTimerRef.current = null;
    }
    if (goTimerRef.current) {
      clearTimeout(goTimerRef.current);
      goTimerRef.current = null;
    }
    if (elapsedIntervalRef.current) {
      clearInterval(elapsedIntervalRef.current);
      elapsedIntervalRef.current = null;
    }
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  // === START ROUND ===
  const startRound = useCallback(() => {
    clearAllTimers();
    setLightsOn(0);
    setLightsReady(false);
    setFalseStart(false);
    setReaction(null);
    setMissed(false);
    setScore(0);
    setElapsed(0);
    setPhase("lights");

    let currentLight = 0;
    const lightInterval = setInterval(() => {
      currentLight++;
      setLightsOn(currentLight);

      if (currentLight >= 5) {
        clearInterval(lightInterval);
        setLightsReady(true);

        // random 1.5–3.5s before lights out
        const delay = 1500 + Math.random() * 2000;
        lightTimerRef.current = setTimeout(() => {
          setLightsOn(0);
          setLightsReady(false);
          startTimeRef.current = Date.now();
          setPhase("go");

          // elapsed counter
          elapsedIntervalRef.current = setInterval(() => {
            setElapsed(Date.now() - startTimeRef.current);
          }, 16);

          // 5s max reaction window
          goTimerRef.current = setTimeout(() => {
            if (elapsedIntervalRef.current) {
              clearInterval(elapsedIntervalRef.current);
              elapsedIntervalRef.current = null;
            }
            setMissed(true);
            setReaction(null);
            setScore(0);
            setPhase("result");
          }, 5000);
        }, delay);
      }
    }, 400);
  }, [clearAllTimers]);

  const startGame = () => {
    setRound(1);
    setTotal(0);
    startRound();
  };

  // === HANDLE TAP / CLICK / SPACE ===
  const handleAction = useCallback(() => {
    if (phase === "lights" && !lightsReady) {
      // FALSE START
      clearAllTimers();
      setFalseStart(true);
      setScore(0);
      setReaction(null);
      setPhase("result");
      return;
    }

    if (phase === "go") {
      const ms = Date.now() - startTimeRef.current;
      clearAllTimers();
      setReaction(ms);
      setScore(scoreForReaction(ms));
      setTotal(t => t + scoreForReaction(ms));
      setPhase("result");
    }
  }, [phase, lightsReady, clearAllTimers]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        if (phase === "intro") startGame();
        else handleAction();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, handleAction]);

  const nextRound = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("f1", total);
      goHome();
      return;
    }
    setRound(r => r + 1);
    startRound();
  };

  // === HEADER ===
  const Header = (
    <header style={styles.topBar}>
      <button onClick={goHome} className="icon-btn" style={styles.backBtn} aria-label="back">
        <ArrowLeft size={20} />
      </button>
      <div style={styles.gameTitle}>
        {phase === "intro" && "glazik game"}
        {phase === "result" && (language === "ru" ? "результат" : "result")}
        {(phase === "lights" || phase === "ready" || phase === "go") &&
          `${t.game.f1.round} ${round}/${MAX_ROUNDS}`}
      </div>
      <div style={styles.scoreDisplay}>
        {total} {language === "ru" ? "очков" : "pts"}
      </div>
    </header>
  );

  // === INTRO ===
  if (phase === "intro") {
    return (
      <div style={styles.container}>
        {Header}
        <main style={styles.introMain}>
          <div style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "var(--accent-f1-bg)" }}>
              <Zap size={36} strokeWidth={1.5} style={{ color: "var(--accent-f1)" }} />
            </div>
            <h1 style={{ ...styles.gameTitleText, color: "var(--accent-f1)" }}>
              {t.game.f1.title}
            </h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "Загорятся 5 огней. Когда они погаснут — тапай как можно быстрее. Раньше времени = фальстарт."
                : "5 lights turn on. When they go out — tap as fast as you can. Too early = false start."}
            </p>

            <div style={styles.rulesList}>
              <Rule n={String(MAX_ROUNDS)} label={language === "ru" ? "раундов" : "rounds"} />
              <Rule n={"1000"} label={language === "ru" ? "макс очков" : "max pts"} />
              <Rule n={"~150ms"} label={language === "ru" ? "рекорд" : "top tier"} />
            </div>

            <button onClick={startGame} style={styles.playBtn}>
              {language === "ru" ? "начать" : "start"}
            </button>
            <p style={styles.kbdHint}>
              или нажми <kbd style={styles.kbd}>space</kbd>
            </p>
          </div>
        </main>
      </div>
    );
  }

  // === GAME (lights/ready/go) ===
  if (phase === "lights" || phase === "ready" || phase === "go") {
    const isGo = phase === "go";

    return (
      <div style={styles.container}>
        {Header}
        <main style={styles.gameMain}>
          <p style={styles.phaseHint}>
            {phase === "lights" && !lightsReady && (language === "ru" ? "жди" : "wait")}
            {phase === "lights" && lightsReady && (language === "ru" ? "смотри внимательно" : "stay focused")}
            {isGo && (language === "ru" ? "жми!" : "tap!")}
          </p>

          <button
            onClick={handleAction}
            style={{
              ...styles.gameArea,
              ...(isGo ? styles.gameAreaGo : {}),
            }}
            aria-label="tap to react"
          >
            {/* F1-style light bar */}
            <div style={styles.lightsBar}>
              {[0, 1, 2, 3, 4].map(i => (
                <div
                  key={i}
                  style={{
                    ...styles.light,
                    background: i < lightsOn ? "#CC0000" : "#1F1D1A",
                    boxShadow:
                      i < lightsOn
                        ? "0 0 32px rgba(204,0,0,0.85), inset 0 0 16px rgba(255,120,120,0.6)"
                        : "inset 0 2px 6px rgba(0,0,0,0.4)",
                  }}
                />
              ))}
            </div>

            {/* center message */}
            <div style={styles.centerArea}>
              {phase === "go" ? (
                <>
                  <div style={styles.goBigText}>GO</div>
                  <div style={styles.timerReadout}>
                    {(elapsed / 1000).toFixed(3)}s
                  </div>
                </>
              ) : lightsReady ? (
                <div style={styles.pulseDot} />
              ) : null}
            </div>
          </button>

          <p style={styles.tapHint}>
            {language === "ru"
              ? "тапни в любую точку экрана"
              : "tap anywhere on the screen"}
          </p>
        </main>
      </div>
    );
  }

  // === RESULT ===
  const grade = gradeForReaction(reaction ?? 9999, falseStart);

  return (
    <div style={styles.container}>
      {Header}
      <main style={styles.gameMain}>
        <div style={styles.resultCard}>
          {/* grade badge */}
          <div style={{ ...styles.gradeBadge, ...styles[`grade_${grade.tone}`] }}>
            {grade.label}
          </div>

          {/* main score */}
          <div style={styles.resultScore}>
            <span style={styles.resultScoreValue}>{score}</span>
            <span style={styles.resultLabel}>
              {language === "ru" ? "очков" : "points"}
            </span>
          </div>

          {/* reaction time */}
          <div style={styles.statRow}>
            <div style={styles.statItem}>
              <div style={styles.statLabel}>
                {language === "ru" ? "реакция" : "reaction"}
              </div>
              <div style={styles.statValue}>
                {reaction !== null ? `${reaction}ms` : "—"}
              </div>
            </div>
            <div style={styles.statDivider} />
            <div style={styles.statItem}>
              <div style={styles.statLabel}>
                {language === "ru" ? "всего" : "total"}
              </div>
              <div style={styles.statValue}>{total}</div>
            </div>
          </div>

          {/* missed hint */}
          {missed && (
            <p style={styles.missHint}>
              {language === "ru"
                ? "время вышло — тапни быстрее в следующий раз"
                : "time's up — tap faster next time"}
            </p>
          )}

          <button onClick={nextRound} style={styles.nextBtn}>
            {round >= MAX_ROUNDS
              ? language === "ru" ? "закончить" : "finish"
              : language === "ru" ? "дальше" : "next"} →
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
  // ==== LAYOUT ====
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
  },

  // ==== TOP BAR ====
  topBar: {
    height: "64px",
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },

  backBtn: {
    width: "40px",
    height: "40px",
    borderRadius: "10px",
    border: "1px solid var(--border-subtle)",
    background: "transparent",
    color: "var(--text-secondary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "all 200ms cubic-bezier(0.16,1,0.3,1)",
  },

  gameTitle: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: "15px",
    color: "var(--text-primary)",
    letterSpacing: "-0.01em",
  },

  scoreDisplay: {
    fontFamily: "var(--font-body)",
    fontWeight: 500,
    fontSize: "14px",
    color: "var(--text-secondary)",
    minWidth: "90px",
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
  },

  // ==== INTRO ====
  introMain: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 24px",
  },

  introCard: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "20px",
    padding: "48px 40px",
    maxWidth: "420px",
    width: "100%",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06), 0 1px 2px rgba(20,18,14,0.04)",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },

  cardIcon: {
    width: "64px",
    height: "64px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  gameTitleText: {
    fontFamily: "var(--font-heading)",
    fontSize: "28px",
    fontWeight: 600,
    marginTop: "20px",
    letterSpacing: "-0.02em",
  },

  introDesc: {
    fontFamily: "var(--font-body)",
    fontSize: "15px",
    color: "var(--text-secondary)",
    marginTop: "16px",
    lineHeight: 1.6,
    maxWidth: "320px",
  },

  rulesList: {
    display: "flex",
    justifyContent: "center",
    gap: "32px",
    marginTop: "32px",
    flexWrap: "wrap",
  },

  ruleItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },

  ruleNumber: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: "18px",
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
  },

  ruleText: {
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    color: "var(--text-tertiary)",
  },

  playBtn: {
    marginTop: "32px",
    padding: "14px 36px",
    background: "var(--accent-f1)",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "10px",
    fontFamily: "var(--font-body)",
    fontWeight: 500,
    fontSize: "15px",
    cursor: "pointer",
    transition: "transform 200ms cubic-bezier(0.16,1,0.3,1), box-shadow 200ms",
    boxShadow: "0 4px 12px rgba(204,75,0,0.25)",
  },

  kbdHint: {
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    color: "var(--text-tertiary)",
    marginTop: "16px",
  },

  kbd: {
    display: "inline-block",
    padding: "2px 8px",
    background: "var(--bg-overlay)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "4px",
    fontFamily: "var(--font-mono)",
    fontSize: "11px",
    color: "var(--text-secondary)",
    marginLeft: "4px",
  },

  // ==== GAMEPLAY ====
  gameMain: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px 24px",
    gap: "20px",
  },

  phaseHint: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.16em",
    fontWeight: 500,
  },

  gameArea: {
    width: "100%",
    maxWidth: "560px",
    minHeight: "420px",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "20px",
    padding: "60px 40px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "40px",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06), 0 1px 2px rgba(20,18,14,0.04)",
    transition: "border-color 200ms cubic-bezier(0.16,1,0.3,1), transform 100ms",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    outline: "none",
  },

  gameAreaGo: {
    borderColor: "var(--accent-f1)",
    borderWidth: "2px",
    boxShadow: "0 0 0 4px rgba(204,75,0,0.08), 0 4px 24px rgba(20,18,14,0.06)",
  },

  // ==== LIGHTS BAR ====
  lightsBar: {
    display: "flex",
    gap: "20px",
    padding: "20px 28px",
    background: "#0E0D0C",
    borderRadius: "16px",
    boxShadow: "inset 0 2px 8px rgba(0,0,0,0.4), 0 1px 0 rgba(255,255,255,0.04)",
  },

  light: {
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    transition: "background 120ms cubic-bezier(0.16,1,0.3,1), box-shadow 120ms",
  },

  // ==== CENTER AREA ====
  centerArea: {
    minHeight: "120px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
  },

  goBigText: {
    fontFamily: "var(--font-heading)",
    fontSize: "84px",
    fontWeight: 700,
    color: "var(--accent-f1)",
    letterSpacing: "-0.04em",
    lineHeight: 1,
    animation: "goPulse 400ms cubic-bezier(0.16,1,0.3,1)",
  },

  timerReadout: {
    fontFamily: "var(--font-mono)",
    fontSize: "20px",
    color: "var(--text-secondary)",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.01em",
  },

  pulseDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "var(--accent-f1)",
    animation: "readyPulse 800ms ease-in-out infinite",
  },

  tapHint: {
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    color: "var(--text-tertiary)",
    letterSpacing: "0.04em",
  },

  // ==== RESULT ====
  resultCard: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "20px",
    padding: "40px 32px",
    maxWidth: "480px",
    width: "100%",
    boxShadow: "0 4px 24px rgba(20,18,14,0.06), 0 1px 2px rgba(20,18,14,0.04)",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "20px",
  },

  gradeBadge: {
    fontFamily: "var(--font-body)",
    fontWeight: 500,
    fontSize: "12px",
    padding: "6px 14px",
    borderRadius: "999px",
    textTransform: "lowercase",
    letterSpacing: "0.02em",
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

  resultScore: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginTop: "4px",
  },

  resultScoreValue: {
    fontFamily: "var(--font-heading)",
    fontSize: "84px",
    fontWeight: 600,
    color: "var(--text-primary)",
    lineHeight: 1,
    letterSpacing: "-0.04em",
    fontVariantNumeric: "tabular-nums",
  },

  resultLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-tertiary)",
    marginTop: "6px",
  },

  // ==== STATS ====
  statRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
    width: "100%",
    padding: "16px 0",
    borderTop: "1px solid var(--border-subtle)",
    borderBottom: "1px solid var(--border-subtle)",
  },

  statItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    minWidth: "80px",
  },

  statDivider: {
    width: "1px",
    height: "32px",
    background: "var(--border-subtle)",
  },

  statLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "11px",
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.1em",
  },

  statValue: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: "20px",
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.01em",
  },

  missHint: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-tertiary)",
    marginTop: "-4px",
  },

  nextBtn: {
    padding: "14px 36px",
    background: "var(--accent-f1)",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "10px",
    fontFamily: "var(--font-body)",
    fontWeight: 500,
    fontSize: "15px",
    cursor: "pointer",
    transition: "transform 200ms cubic-bezier(0.16,1,0.3,1), box-shadow 200ms",
    boxShadow: "0 4px 12px rgba(204,75,0,0.25)",
    marginTop: "4px",
  },
};