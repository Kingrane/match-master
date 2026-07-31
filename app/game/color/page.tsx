"use client";

import { useState, useEffect, useRef } from "react";
import { Palette, Check } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";
import { Header } from "../../components/Header";

type Phase = "intro" | "countdown" | "show" | "guess" | "result";

const MAX_ROUNDS = 5;
const SHOW_DURATION_MS = 5000;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0")).join("");

const colorDistance = (
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
) => {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
};

export default function ColorGame() {
  const { saveScore } = useProfile();
  const { t, language } = useLanguage();

  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(3);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [target, setTarget] = useState({ r: 128, g: 128, b: 128 });
  const [user, setUser] = useState({ r: 128, g: 128, b: 128 });
  const [showTime, setShowTime] = useState(SHOW_DURATION_MS);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const goHome = () => {
    window.location.href = "/";
  };

  const clearTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
    timerRef.current = null;
    intervalRef.current = null;
  };

  const generateColor = () => {
    setTarget({
      r: Math.floor(Math.random() * 256),
      g: Math.floor(Math.random() * 256),
      b: Math.floor(Math.random() * 256),
    });
  };

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count > 0) {
      timerRef.current = setTimeout(() => setCount((c) => c - 1), 900);
    } else {
      clearTimers();
      generateColor();
      setShowTime(SHOW_DURATION_MS);
      setPhase("show");
    }
    return clearTimers;
  }, [phase, count]);

  useEffect(() => {
    if (phase !== "show") return;
    const start = Date.now();
    intervalRef.current = setInterval(() => {
      const left = SHOW_DURATION_MS - (Date.now() - start);
      setShowTime(Math.max(0, left));
    }, 50);
    timerRef.current = setTimeout(() => {
      clearTimers();
      setShowTime(0);
      setPhase("guess");
    }, SHOW_DURATION_MS);
    return clearTimers;
  }, [phase]);

  const startGame = () => {
    clearTimers();
    setRound(1);
    setScore(0);
    setTotalScore(0);
    setUser({ r: 128, g: 128, b: 128 });
    setCount(3);
    setShowTime(SHOW_DURATION_MS);
    setPhase("countdown");
  };

  const submitGuess = () => {
    const dist = colorDistance(target, user);
    const maxDist = Math.sqrt(3 * 255 * 255);
    const accuracy = 1 - dist / maxDist;
    const roundScore = Math.round(clamp(accuracy, 0, 1) * 100);
    setScore(roundScore);
    setTotalScore((s) => s + roundScore);
    setPhase("result");
  };

  const nextRound = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("color", totalScore);
      goHome();
      return;
    }
    setRound((r) => r + 1);
    setUser({ r: 128, g: 128, b: 128 });
    setCount(3);
    setShowTime(SHOW_DURATION_MS);
    setPhase("countdown");
  };

  const accuracy = 1 - colorDistance(target, user) / Math.sqrt(3 * 255 * 255);
  const accuracyPct = Math.round(clamp(accuracy, 0, 1) * 100);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header showBack gameTitle={`${t.game.color.title} (${round}/${MAX_ROUNDS})`} />

      {phase === "intro" && (
        <main style={styles.introMain}>
          <div className="card card-color" style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "var(--bg-surface)" }}>
              <Palette size={40} style={{ color: "var(--accent-color-text)" }} />
            </div>
            <h1 style={{ ...styles.gameTitleText, color: "var(--accent-color-text)" }}>
              {t.game.color.title}
            </h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "На 5 секунд появится цвет — запомни его оттенок. Затем воспроизведи его с помощью ползунков RGB."
                : "A color appears for 5 seconds — memorize its shade. Then recreate it using RGB sliders."}
            </p>

            <div style={styles.rulesList}>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>5</span>
                <span style={styles.ruleText}>{language === "ru" ? "раундов" : "rounds"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>5 сек</span>
                <span style={styles.ruleText}>{language === "ru" ? "время" : "time"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>100</span>
                <span style={styles.ruleText}>{language === "ru" ? "макс очков" : "max pts"}</span>
              </div>
            </div>

            <button
              onClick={startGame}
              className="play-btn"
              style={{ marginTop: "32px", background: "var(--accent-color-text)", color: "#fff" }}
            >
              {language === "ru" ? "Начать игру" : "Start game"}
            </button>
          </div>
        </main>
      )}

      {phase === "countdown" && (
        <main style={styles.gameMain}>
          <div style={styles.countdownBox}>
            <div style={{ ...styles.countdownNumber, color: "var(--accent-color-text)" }}>
              {count > 0 ? count : "•"}
            </div>
            <p style={styles.countdownText}>
              {language === "ru" ? "Приготовься запоминать..." : "Get ready..."}
            </p>
          </div>
        </main>
      )}

      {phase === "show" && (
        <main style={styles.gameMain}>
          {/* Strictly fixed grid layout: 400px square on left, fixed timer on right - NO layout shifting! */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "400px 140px",
              gap: "32px",
              alignItems: "center",
              width: "572px",
            }}
          >
            {/* 400x400 box according to AGENTS.md */}
            <div
              style={{
                width: "400px",
                height: "400px",
                borderRadius: "var(--radius-xl)",
                background: rgbToHex(target.r, target.g, target.b),
                boxShadow: "var(--shadow-floating)",
                border: "2px solid var(--border-medium)",
                flexShrink: 0,
              }}
            />
            {/* timer stack formatted X.Xc in black #1A1916 */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", width: "140px" }}>
              <span style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--text-tertiary)" }}>
                {language === "ru" ? "Осталось" : "Left"}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "56px",
                  fontWeight: 800,
                  color: "#1A1916",
                  lineHeight: 1,
                  marginTop: "8px",
                  fontVariantNumeric: "tabular-nums",
                  display: "inline-block",
                  width: "120px",
                }}
              >
                {(showTime / 1000).toFixed(1)}c
              </span>
            </div>
          </div>
        </main>
      )}

      {phase === "guess" && (
        <main style={styles.gameMain}>
          <div className="card card-color" style={{ padding: "40px", maxWidth: "600px", width: "100%" }}>
            <p style={styles.questionText}>
              {language === "ru" ? "Воспроизведи запомненный цвет" : "Recreate the memorized color"}
            </p>

            <div style={{ display: "flex", gap: "32px", alignItems: "center", justifyContent: "center", flexWrap: "wrap", marginBottom: "32px" }}>
              {/* 200x200 preview box according to AGENTS.md */}
              <div
                style={{
                  width: "200px",
                  height: "200px",
                  borderRadius: "var(--radius-xl)",
                  background: rgbToHex(user.r, user.g, user.b),
                  boxShadow: "var(--shadow-card)",
                  border: "2px solid var(--border-medium)",
                  flexShrink: 0,
                }}
              />

              {/* RGB Controls */}
              <div style={{ flex: 1, minWidth: "240px", display: "flex", flexDirection: "column", gap: "20px" }}>
                <SliderRow label="R" value={user.r} onChange={(v) => setUser({ ...user, r: v })} color="#EF4444" />
                <SliderRow label="G" value={user.g} onChange={(v) => setUser({ ...user, g: v })} color="#10B981" />
                <SliderRow label="B" value={user.b} onChange={(v) => setUser({ ...user, b: v })} color="#3B82F6" />
              </div>
            </div>

            <button
              onClick={submitGuess}
              className="play-btn"
              style={{ background: "var(--accent-color-text)", color: "#fff", width: "100%" }}
            >
              <Check size={18} />
              {t.game.color.submit}
            </button>
          </div>
        </main>
      )}

      {phase === "result" && (
        <main style={styles.gameMain}>
          <div className="card card-color" style={{ padding: "48px", maxWidth: "640px", width: "100%", textAlign: "center" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "64px", color: "var(--accent-color-text)" }}>
              {score}
            </span>
            <span style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--text-secondary)" }}>
              {language === "ru" ? "очков за раунд" : "round pts"} ({accuracyPct}% {language === "ru" ? "точность" : "accuracy"})
            </span>

            {/* Two 240x240 blocks in one row under each RGB according to AGENTS.md */}
            <div style={{ display: "flex", justifyContent: "center", gap: "32px", margin: "32px 0", flexWrap: "wrap" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                <span style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "14px" }}>
                  {language === "ru" ? "Правильный цвет" : "Target color"}
                </span>
                <div
                  style={{
                    width: "240px",
                    height: "240px",
                    borderRadius: "var(--radius-xl)",
                    background: rgbToHex(target.r, target.g, target.b),
                    boxShadow: "var(--shadow-card)",
                    border: "2px solid var(--border-medium)",
                  }}
                />
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "14px" }}>
                  RGB({target.r}, {target.g}, {target.b})
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                <span style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "14px" }}>
                  {language === "ru" ? "Твой ответ" : "Your answer"}
                </span>
                <div
                  style={{
                    width: "240px",
                    height: "240px",
                    borderRadius: "var(--radius-xl)",
                    background: rgbToHex(user.r, user.g, user.b),
                    boxShadow: "var(--shadow-card)",
                    border: "2px solid var(--border-medium)",
                  }}
                />
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "14px" }}>
                  RGB({user.r}, {user.g}, {user.b})
                </span>
              </div>
            </div>

            <button
              onClick={nextRound}
              className="play-btn"
              style={{ background: "var(--accent-color-text)", color: "#fff" }}
            >
              {round >= MAX_ROUNDS ? t.game.color.finish : t.game.color.next}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}

function SliderRow({ label, value, onChange, color }: { label: string; value: number; onChange: (v: number) => void; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
      <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800, width: "20px", color }}>{label}</span>
      <input
        type="range"
        min={0}
        max={255}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        style={{ flex: 1 }}
      />
      <input
        type="number"
        min={0}
        max={255}
        value={value}
        onChange={(e) => onChange(Math.min(255, Math.max(0, parseInt(e.target.value) || 0)))}
        style={{
          width: "60px",
          padding: "6px 8px",
          borderRadius: "var(--radius-sm)",
          fontSize: "14px",
          textAlign: "center",
          fontFamily: "var(--font-mono)",
          fontWeight: 700,
        }}
      />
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
    alignItems: "center",
    justifyContent: "center",
    padding: "48px var(--page-padding)",
    position: "relative",
    zIndex: 1,
  },
  countdownBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  countdownNumber: {
    fontFamily: "var(--font-display)",
    fontSize: "140px",
    lineHeight: 1,
  },
  countdownText: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: "24px",
    color: "var(--text-secondary)",
    marginTop: "16px",
  },
  questionText: {
    fontFamily: "var(--font-heading)",
    fontWeight: 700,
    fontSize: "20px",
    color: "var(--text-primary)",
    marginBottom: "24px",
  },
};