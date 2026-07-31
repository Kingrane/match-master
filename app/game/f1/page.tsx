"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Zap } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";
import { Header } from "../../components/Header";

type Phase = "intro" | "lights" | "ready" | "go" | "result";

const MAX_ROUNDS = 5;

function scoreForReaction(ms: number): number {
  if (ms <= 150) return 1000;
  if (ms >= 800) return 0;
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

        const delay = 1500 + Math.random() * 2000;
        lightTimerRef.current = setTimeout(() => {
          setLightsOn(0);
          setLightsReady(false);
          startTimeRef.current = Date.now();
          setPhase("go");

          elapsedIntervalRef.current = setInterval(() => {
            setElapsed(Date.now() - startTimeRef.current);
          }, 16);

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

  const handleAction = useCallback(() => {
    if (phase === "lights" && !lightsReady) {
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
      setTotal((t) => t + scoreForReaction(ms));
      setPhase("result");
    }
  }, [phase, lightsReady, clearAllTimers]);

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
    setRound((r) => r + 1);
    startRound();
  };

  const grade = gradeForReaction(reaction ?? 9999, falseStart);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header showBack gameTitle={`${t.game.f1.title} (${round}/${MAX_ROUNDS})`} />

      {phase === "intro" && (
        <main style={styles.introMain}>
          <div className="card card-f1" style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "var(--bg-surface)" }}>
              <Zap size={36} style={{ color: "var(--accent-f1-text)" }} />
            </div>
            <h1 style={{ ...styles.gameTitleText, color: "var(--accent-f1-text)" }}>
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

            <button
              onClick={startGame}
              className="play-btn"
              style={{ marginTop: "32px", background: "var(--accent-f1-text)", color: "#fff" }}
            >
              {language === "ru" ? "Начать" : "Start"}
            </button>
            <p style={styles.kbdHint}>
              {language === "ru" ? "или нажми" : "or press"} <kbd style={styles.kbd}>space</kbd>
            </p>
          </div>
        </main>
      )}

      {(phase === "lights" || phase === "ready" || phase === "go") && (
        <main style={styles.gameMain}>
          <p style={styles.phaseHint}>
            {phase === "lights" && !lightsReady && (language === "ru" ? "Жди..." : "Wait...")}
            {phase === "lights" && lightsReady && (language === "ru" ? "Смотри внимательно..." : "Stay focused...")}
            {phase === "go" && (language === "ru" ? "Жми!" : "Tap now!")}
          </p>

          <button
            onClick={handleAction}
            style={{
              ...styles.gameArea,
              ...(phase === "go" ? styles.gameAreaGo : {}),
            }}
            aria-label="tap to react"
          >
            <div style={styles.lightsBar}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  style={{
                    ...styles.light,
                    background: i < lightsOn ? "#EF4444" : "#26222E",
                    boxShadow:
                      i < lightsOn
                        ? "0 0 32px rgba(239, 68, 68, 0.9), inset 0 0 16px rgba(255, 180, 180, 0.8)"
                        : "inset 0 2px 6px rgba(0,0,0,0.4)",
                  }}
                />
              ))}
            </div>

            <div style={styles.centerArea}>
              {phase === "go" ? (
                <>
                  <div style={styles.goBigText}>GO</div>
                  <div style={styles.timerReadout}>{(elapsed / 1000).toFixed(3)}s</div>
                </>
              ) : lightsReady ? (
                <div style={styles.pulseDot} />
              ) : null}
            </div>
          </button>

          <p style={styles.tapHint}>
            {language === "ru" ? "кликни в любую точку экрана" : "tap anywhere on screen"}
          </p>
        </main>
      )}

      {phase === "result" && (
        <main style={styles.gameMain}>
          <div className="card card-f1" style={styles.resultCard}>
            <div style={{ ...styles.gradeBadge, ...styles[`grade_${grade.tone}`] }}>
              {grade.label}
            </div>

            <div style={styles.resultScore}>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "64px",
                  color: "var(--accent-f1-text)",
                }}
              >
                {score}
              </span>
              <span style={styles.resultLabel}>{language === "ru" ? "очков за раунд" : "round pts"}</span>
            </div>

            <div style={styles.statRow}>
              <div style={styles.statItem}>
                <div style={styles.statLabel}>{language === "ru" ? "реакция" : "reaction"}</div>
                <div style={styles.statValue}>
                  {reaction !== null ? `${(reaction / 1000).toFixed(2)}c (${reaction}ms)` : "—"}
                </div>
              </div>
              <div style={styles.statDivider} />
              <div style={styles.statItem}>
                <div style={styles.statLabel}>{language === "ru" ? "всего" : "total"}</div>
                <div style={styles.statValue}>{total}</div>
              </div>
            </div>

            {missed && (
              <p style={styles.missHint}>
                {language === "ru"
                  ? "время вышло — тапни быстрее в следующий раз"
                  : "time's up — tap faster next time"}
              </p>
            )}

            <button
              onClick={nextRound}
              className="play-btn"
              style={{ marginTop: "24px", background: "var(--accent-f1-text)", color: "#fff" }}
            >
              {round >= MAX_ROUNDS
                ? language === "ru" ? "Завершить" : "Finish"
                : language === "ru" ? "Далее" : "Next"}
            </button>
          </div>
        </main>
      )}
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
  },
  gameMain: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px var(--page-padding)",
    gap: "20px",
    position: "relative",
    zIndex: 1,
  },
  phaseHint: {
    fontFamily: "var(--font-heading)",
    fontSize: "14px",
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.14em",
    fontWeight: 700,
  },
  gameArea: {
    width: "100%",
    maxWidth: "600px",
    minHeight: "420px",
    background: "var(--bg-surface)",
    border: "2px solid var(--border-medium)",
    borderRadius: "var(--radius-xl)",
    padding: "48px 32px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "36px",
    boxShadow: "var(--shadow-card)",
    transition: "border-color var(--duration-base) var(--ease-out)",
    userSelect: "none",
    outline: "none",
  },
  gameAreaGo: {
    borderColor: "var(--accent-f1-text)",
    boxShadow: "0 0 0 4px var(--accent-f1-border)",
  },
  lightsBar: {
    display: "flex",
    gap: "24px",
    padding: "24px 32px",
    background: "#100D14",
    borderRadius: "var(--radius-xl)",
    boxShadow: "inset 0 2px 8px rgba(0,0,0,0.5)",
  },
  light: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    transition: "background 120ms ease-out, box-shadow 120ms ease-out",
  },
  centerArea: {
    minHeight: "120px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
  },
  goBigText: {
    fontFamily: "var(--font-display)",
    fontSize: "96px",
    color: "var(--accent-f1-text)",
    lineHeight: 1,
  },
  timerReadout: {
    fontFamily: "var(--font-display)",
    fontSize: "28px",
    color: "var(--text-primary)",
  },
  pulseDot: {
    width: "12px",
    height: "12px",
    borderRadius: "50%",
    background: "var(--accent-f1-text)",
  },
  tapHint: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-tertiary)",
  },
  resultCard: {
    padding: "48px",
    maxWidth: "460px",
    width: "100%",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  gradeBadge: {
    fontFamily: "var(--font-body)",
    fontWeight: 700,
    fontSize: "13px",
    padding: "6px 16px",
    borderRadius: "var(--radius-full)",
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
    marginTop: "8px",
  },
  resultLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "14px",
    color: "var(--text-secondary)",
    marginTop: "4px",
  },
  statRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
    width: "100%",
    padding: "16px 0",
    borderTop: "1.5px solid var(--border-subtle)",
    borderBottom: "1.5px solid var(--border-subtle)",
    marginTop: "16px",
  },
  statItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },
  statDivider: {
    width: "1px",
    height: "32px",
    background: "var(--border-subtle)",
  },
  statLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  statValue: {
    fontFamily: "var(--font-heading)",
    fontWeight: 800,
    fontSize: "20px",
    color: "var(--text-primary)",
  },
  missHint: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-tertiary)",
    marginTop: "8px",
  },
};