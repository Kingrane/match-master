"use client";

import { useState, useEffect, useRef } from "react";
import { Palette, ArrowLeft, Sparkles, Eye, Sliders as SlidersIcon, Check } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";

type Phase = "intro" | "countdown" | "show" | "guess" | "result";

const MAX_ROUNDS = 5;
const SHOW_DURATION_MS = 5000;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0")).join("");

const colorDistance = (
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
) => {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
};

const TRACK_GRADIENT = (active: string) =>
  `linear-gradient(to right, ${active}, var(--track-end))`;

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

  const goToMain = () => { window.location.href = "/"; };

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

  // countdown -> show
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count > 0) {
      timerRef.current = setTimeout(() => setCount(c => c - 1), 900);
    } else {
      clearTimers();
      generateColor();
      setShowTime(SHOW_DURATION_MS);
      setPhase("show");
    }
    return clearTimers;
  }, [phase, count]);

  // show -> guess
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
    const accuracy = 1 - dist / maxDist; // 0..1
    const roundScore = Math.round(clamp(accuracy, 0, 1) * 100);
    setScore(roundScore);
    setTotalScore(s => s + roundScore);
    setPhase("result");
  };

  const nextRound = () => {
    if (round >= MAX_ROUNDS) {
      saveScore("color", totalScore);
      window.location.href = "/";
      return;
    }
    setRound(r => r + 1);
    setUser({ r: 128, g: 128, b: 128 });
    setCount(3);
    setShowTime(SHOW_DURATION_MS);
    setPhase("countdown");
  };

  // derived
  const accuracy = 1 - colorDistance(target, user) / Math.sqrt(3 * 255 * 255);
  const accuracyLabel = language === "ru" ? "точность" : "accuracy";
  const ptsLabel = language === "ru" ? "очков" : "pts";
  const roundLabel = language === "ru" ? "раунд" : "round";

  const tr = t.game.color;

  if (phase === "intro") {
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title="glazik game" />
        <main style={styles.introMain}>
          <div style={styles.introCard}>
            <div style={styles.introGlow} />
            <div style={{ ...styles.cardIcon, background: "var(--accent-color-bg)" }}>
              <Palette size={36} style={{ color: "var(--accent-color)" }} />
            </div>
            <h1 style={styles.gameTitleText}>{tr.title}</h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "На 5 секунд появится цвет — запомни его оттенок. Затем собери такой же из ползунков RGB. Чем точнее совпадение, тем больше очков."
                : "A color appears for 5 seconds — memorize its shade. Then rebuild it with the RGB sliders. The closer your match, the more points."}
            </p>

            <div style={styles.steps}>
              <Step n={1} icon={<Eye size={18} />} label={language === "ru" ? "смотри" : "watch"} />
              <Step n={2} icon={<SlidersIcon size={18} />} label={language === "ru" ? "собирай" : "build"} />
              <Step n={3} icon={<Check size={18} />} label={language === "ru" ? "сравни" : "match"} />
            </div>

            <div style={styles.rulesList}>
              <Rule n="5" label={language === "ru" ? "раундов" : "rounds"} />
              <Rule n="5c" label={language === "ru" ? "запоминание" : "memorize"} />
              <Rule n="100" label={language === "ru" ? "макс очков" : "max pts"} />
            </div>

            <button onClick={startGame} style={styles.playBtn}>
              <Sparkles size={18} style={{ marginRight: 8, verticalAlign: -3 }} />
              {language === "ru" ? "начать игру" : "start game"}
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "countdown") {
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title={`${tr.round} ${round}/${MAX_ROUNDS}`} score={totalScore} t={t} lang={language} />
        <main style={styles.gameMain}>
          <div style={styles.countdownBox}>
            <div style={styles.countdownNumber}>{count > 0 ? count : "•"}</div>
            <p style={styles.countdownText}>
              {language === "ru" ? "Приготовься запоминать" : "Get ready to memorize"}
            </p>
            <div style={styles.countdownHint}>
              {language === "ru" ? "цвет появится через" : "color appears in"} <strong>{count}</strong>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "show") {
    const seconds = (showTime / 1000).toFixed(1);
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title={`${tr.round} ${round}/${MAX_ROUNDS}`} score={totalScore} t={t} lang={language} />
        <main style={styles.gameMain}>
          <div style={styles.memorizeWrap}>
            <div style={styles.stage}>
              <div
                style={{
                  ...styles.bigColorBox,
                  background: rgbToHex(target.r, target.g, target.b),
                }}
              />
              <div style={styles.timerBox}>
                <span style={styles.timerLabel}>{language === "ru" ? "осталось" : "left"}</span>
                <span style={styles.timerValue}>{seconds}<span style={styles.timerUnit}>c</span></span>
                <div style={styles.timerBarTrack}>
                  <div style={{ ...styles.timerBarFill, width: `${(showTime / SHOW_DURATION_MS) * 100}%` }} />
                </div>
              </div>
            </div>
            <p style={styles.rememberText}>
              <Eye size={18} style={{ verticalAlign: -3, marginRight: 8, color: "var(--accent-color)" }} />
              {tr.memorize}
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "guess") {
    return (
      <div style={styles.container}>
        <TopBar onBack={goToMain} title={`${tr.round} ${round}/${MAX_ROUNDS}`} score={totalScore} t={t} lang={language} />
        <main style={styles.gameMain}>
          <div style={styles.guessCard}>
            <p style={styles.questionText}>{tr.match}</p>

            <div style={styles.previewRow}>
              <ColorChip
                label={language === "ru" ? "предпросмотр" : "preview"}
                color={user}
                big
              />
              <div style={styles.hexBox}>
                <span style={styles.hexLabel}>HEX</span>
                <span style={styles.hexValue}>{rgbToHex(user.r, user.g, user.b).toUpperCase()}</span>
              </div>
            </div>

            <div style={styles.sliders}>
              <SliderRow
                label="R"
                value={user.r}
                onChange={v => setUser({ ...user, r: v })}
                channel="r"
                accent="var(--rgb-r)"
              />
              <SliderRow
                label="G"
                value={user.g}
                onChange={v => setUser({ ...user, g: v })}
                channel="g"
                accent="var(--rgb-g)"
              />
              <SliderRow
                label="B"
                value={user.b}
                onChange={v => setUser({ ...user, b: v })}
                channel="b"
                accent="var(--rgb-b)"
              />
            </div>

            <button onClick={submitGuess} style={styles.submitBtn}>
              <Check size={18} style={{ marginRight: 8, verticalAlign: -3 }} />
              {language === "ru" ? "проверить" : "check"}
            </button>
          </div>
        </main>
      </div>
    );
  }

  // result
  const accuracyPct = Math.round(clamp(accuracy, 0, 1) * 100);
  const verdict =
    accuracyPct >= 90 ? (language === "ru" ? "идеально!" : "perfect!")
      : accuracyPct >= 70 ? (language === "ru" ? "отлично" : "great")
        : accuracyPct >= 45 ? (language === "ru" ? "неплохо" : "not bad")
          : (language === "ru" ? "попробуй ещё" : "try again");

  return (
    <div style={styles.container}>
      <TopBar
        onBack={goToMain}
        title={language === "ru" ? "результат раунда" : "round result"}
        t={t}
        lang={language}
      />
      <main style={styles.gameMain}>
        <div style={styles.resultCard}>
          <div style={styles.resultHero}>
            <div style={styles.resultScore}>{score}</div>
            <div style={styles.resultLabel}>{ptsLabel}</div>
            <div style={styles.resultVerdict}>{verdict}</div>
          </div>

          <div style={styles.resultColors}>
            <ResultSwatch
              label={language === "ru" ? "правильный" : "correct"}
              color={target}
              border
            />
            <div style={styles.resultArrow}>→</div>
            <ResultSwatch
              label={language === "ru" ? "твой" : "yours"}
              color={user}
            />
          </div>

          <div style={styles.accuracyRow}>
            <div style={styles.accuracyTop}>
              <span style={styles.accuracyLabel}>{accuracyLabel}</span>
              <span style={styles.accuracyValue}>{accuracyPct}%</span>
            </div>
            <div style={styles.accuracyTrack}>
              <div style={{ ...styles.accuracyFill, width: `${accuracyPct}%` }} />
            </div>
          </div>

          <div style={styles.totalScore}>
            {language === "ru" ? "всего" : "total"} <strong>{totalScore}</strong> {ptsLabel}
          </div>

          <button onClick={nextRound} style={styles.nextBtn}>
            {round >= MAX_ROUNDS ? tr.finish : tr.next}
          </button>
        </div>
      </main>
    </div>
  );
}

/* ---------- tiny components ---------- */

function TopBar({
  onBack, title, score, t, lang,
}: {
  onBack: () => void;
  title: string;
  score?: number;
  t?: any;
  lang?: "ru" | "en";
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

function ColorChip({
  label, color, big,
}: { label: string; color: { r: number; g: number; b: number }; big?: boolean }) {
  return (
    <div style={styles.chip}>
      <div
        style={{
          ...(big ? styles.chipBig : styles.chipSmall),
          background: rgbToHex(color.r, color.g, color.b),
        }}
      />
      <span style={styles.chipLabel}>{label}</span>
    </div>
  );
}

function SliderRow({
  label, value, onChange, channel, accent,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  channel: "r" | "g" | "b";
  accent: string;
}) {
  return (
    <div style={styles.sliderRow}>
      <div style={{ ...styles.sliderLabel, color: accent }}>{label}</div>
      <div style={styles.sliderTrack}>
        <div
          style={{
            ...styles.sliderFill,
            width: `${(value / 255) * 100}%`,
            background: accent,
          }}
        />
        <input
          type="range"
          min={0}
          max={255}
          value={value}
          onChange={e => onChange(parseInt(e.target.value, 10))}
          style={{
            ...styles.sliderInput,
            background: TRACK_GRADIENT(accent),
          }}
        />
      </div>
      <div style={styles.sliderValue}>{value}</div>
    </div>
  );
}

function ResultSwatch({
  label, color, border,
}: { label: string; color: { r: number; g: number; b: number }; border?: boolean }) {
  return (
    <div style={styles.resultSwatch}>
      <div
        style={{
          ...styles.resultSwatchBox,
          background: rgbToHex(color.r, color.g, color.b),
          boxShadow: border ? `0 0 0 2px ${rgbToHex(color.r, color.g, color.b)}55 inset` : undefined,
        }}
      />
      <div style={styles.resultSwatchLabel}>{label}</div>
      <div style={styles.resultSwatchRgb}>
        RGB {color.r} {color.g} {color.b}
      </div>
    </div>
  );
}

import type { CSSProperties } from "react";

export const styles: Record<string, CSSProperties> = {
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
      "radial-gradient(closest-side, var(--accent-color-bg), transparent 70%)",
    opacity: 0.7,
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
    background: "var(--accent-color-bg)",
    color: "var(--accent-color)",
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
    background: "var(--accent-color)",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
    display: "inline-flex",
    alignItems: "center",
  },

  /* ---------- countdown ---------- */
  gameMain: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px 20px",
  },
  countdownBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  countdownNumber: {
    fontFamily: "var(--font-display)",
    fontSize: 140,
    color: "var(--accent-color)",
    lineHeight: 1,
    textShadow: "0 12px 40px rgba(0,0,0,0.08)",
  },
  countdownText: {
    fontFamily: "var(--font-heading)",
    fontWeight: 500,
    fontSize: 18,
    color: "var(--text-secondary)",
  },
  countdownHint: {
    marginTop: 6,
    fontFamily: "var(--font-body)",
    fontSize: 13,
    color: "var(--text-tertiary)",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    padding: "6px 12px",
    borderRadius: 999,
  },

  /* ---------- show (memorize) ---------- */
  memorizeWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 18,
  },
  stage: {
    display: "flex",
    alignItems: "center",
    gap: 28,
  },
  bigColorBox: {
    width: 360,
    height: 360,
    borderRadius: 28,
    border: "1px solid rgba(0,0,0,0.06)",
    boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
    flexShrink: 0,
    transition: "background 0.2s ease",
  },
  timerBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    width: 130,
  },
  timerLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 12,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  timerValue: {
    fontFamily: "var(--font-display)",
    fontSize: 44,
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1.1,
    marginTop: 4,
  },
  timerUnit: {
    fontSize: 18,
    color: "var(--text-tertiary)",
    marginLeft: 2,
  },
  timerBarTrack: {
    width: "100%",
    height: 6,
    background: "var(--border-subtle)",
    borderRadius: 999,
    marginTop: 10,
    overflow: "hidden",
  },
  timerBarFill: {
    height: "100%",
    background: "var(--accent-color)",
    borderRadius: 999,
    transition: "width 0.05s linear",
  },
  rememberText: {
    display: "inline-flex",
    alignItems: "center",
    fontFamily: "var(--font-heading)",
    fontWeight: 500,
    fontSize: 16,
    color: "var(--text-primary)",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    padding: "8px 14px",
    borderRadius: 999,
  },

  /* ---------- guess ---------- */
  guessCard: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 24,
    padding: "32px 28px",
    maxWidth: 560,
    width: "100%",
    boxShadow: "var(--shadow-elevated)",
    textAlign: "center",
  },
  questionText: {
    fontFamily: "var(--font-heading)",
    fontWeight: 600,
    fontSize: 18,
    color: "var(--text-primary)",
    marginBottom: 22,
  },
  previewRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    marginBottom: 22,
    flexWrap: "wrap",
  },
  chip: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6,
  },
  chipSmall: {
    width: 36,
    height: 36,
    borderRadius: 10,
    border: "1px solid var(--border-subtle)",
  },
  chipBig: {
    width: 240,
    height: 240,
    borderRadius: 20,
    border: "1px solid var(--border-subtle)",
    boxShadow: "0 12px 30px rgba(0,0,0,0.12)",
  },
  chipLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 11.5,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  hexBox: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    background: "var(--bg-overlay)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 12,
    padding: "10px 14px",
    minWidth: 110,
  },
  hexLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 10.5,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  hexValue: {
    fontFamily: "var(--font-mono)",
    fontSize: 14,
    color: "var(--text-primary)",
    letterSpacing: "0.04em",
  },

  sliders: {
    display: "flex",
    flexDirection: "column",
    gap: 14,
    marginBottom: 22,
  },
  sliderRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  sliderLabel: {
    fontFamily: "var(--font-display)",
    fontWeight: 600,
    fontSize: 16,
    width: 18,
    textAlign: "center",
  },
  sliderTrack: {
    position: "relative",
    flex: 1,
    height: 10,
    borderRadius: 999,
    background: "var(--track-end)",
    overflow: "hidden",
  },
  sliderFill: {
    position: "absolute",
    inset: 0,
    width: "0%",
    borderRadius: 999,
    transition: "width 0.05s linear",
    opacity: 0.85,
  },
  sliderInput: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    margin: 0,
    appearance: "none",
    WebkitAppearance: "none",
    background: "transparent",
    outline: "none",
    cursor: "pointer",
  },
  sliderValue: {
    fontFamily: "var(--font-mono)",
    fontSize: 13,
    color: "var(--text-secondary)",
    width: 36,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
  },

  submitBtn: {
    padding: "13px 28px",
    background: "var(--accent-color)",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
    display: "inline-flex",
    alignItems: "center",
  },

  /* ---------- result ---------- */
  resultCard: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 24,
    padding: "36px 32px",
    maxWidth: 720,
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
    color: "var(--accent-color)",
    background: "var(--accent-color-bg)",
    padding: "4px 12px",
    borderRadius: 999,
  },
  resultColors: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 22,
    marginTop: 26,
    flexWrap: "wrap",
  },
  resultSwatch: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  resultSwatchBox: {
    width: 200,
    height: 200,
    borderRadius: 22,
    border: "1px solid var(--border-subtle)",
    boxShadow: "0 16px 36px rgba(0,0,0,0.14)",
  },
  resultSwatchLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 12,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  resultSwatchRgb: {
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    color: "var(--text-secondary)",
    letterSpacing: "0.02em",
  },
  resultArrow: {
    fontFamily: "var(--font-display)",
    fontSize: 28,
    color: "var(--text-tertiary)",
  },
  accuracyRow: {
    marginTop: 24,
    padding: "14px 16px",
    background: "var(--bg-overlay)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 14,
    textAlign: "left",
  },
  accuracyTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 8,
  },
  accuracyLabel: {
    fontFamily: "var(--font-body)",
    fontSize: 12,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
  },
  accuracyValue: {
    fontFamily: "var(--font-display)",
    fontSize: 16,
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
  },
  accuracyTrack: {
    width: "100%",
    height: 8,
    background: "var(--border-subtle)",
    borderRadius: 999,
    overflow: "hidden",
  },
  accuracyFill: {
    height: "100%",
    background: "var(--accent-color)",
    borderRadius: 999,
    transition: "width 0.4s ease",
  },
  totalScore: {
    marginTop: 18,
    fontFamily: "var(--font-body)",
    fontSize: 14,
    color: "var(--text-secondary)",
  },
  nextBtn: {
    marginTop: 18,
    padding: "13px 28px",
    background: "var(--accent-color)",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    fontFamily: "var(--font-body)",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
  },
};