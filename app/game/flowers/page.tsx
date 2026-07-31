"use client";

import { useState, useEffect, useRef } from "react";
import { Flower, Plus, Minus } from "lucide-react";
import { useProfile } from "../../components/useProfile";
import { useLanguage } from "../../components/LanguageProvider";
import { Header } from "../../components/Header";

const flowerShapes = ["bloom-1", "bloom-2", "bloom-3", "bloom-4", "bloom-5"] as const;
const flowerShadow = [
  "rgba(241, 91, 181, 0.4)",
  "rgba(255, 140, 66, 0.35)",
  "rgba(46, 196, 182, 0.35)",
  "rgba(75, 180, 255, 0.35)",
  "rgba(123, 211, 137, 0.35)",
];

const FlowerSVG = ({ variant, size }: { variant: number; size: number }) => {
  const flowerIndex = Math.abs(variant) % flowerShapes.length;
  const fileName = flowerShapes[flowerIndex];
  const shadow = flowerShadow[flowerIndex] ?? "rgba(0,0,0,0.15)";
  return (
    <img
      src={`/assets/flowers/${fileName}.svg`}
      alt=""
      width={size}
      height={size}
      style={{
        display: "block",
        width: size,
        height: size,
        objectFit: "contain",
        filter: `drop-shadow(0 3px 8px ${shadow})`,
      }}
      draggable={false}
    />
  );
};

export default function FlowersGame() {
  const { saveScore } = useProfile();
  const { t, language } = useLanguage();
  const [gameState, setGameState] = useState<"intro" | "countdown" | "show" | "guess" | "result">("intro");
  const [count, setCount] = useState(3);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [flowerCount, setFlowerCount] = useState(0);
  const [userGuess, setUserGuess] = useState(150);
  const [flowers, setFlowers] = useState<{ x: number; y: number; size: number; rotation: number; variant: number }[]>([]);
  const [showTime, setShowTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const maxRounds = 5;
  const minFlowers = 10;
  const maxFlowers = 300;

  const generateFlowers = () => {
    const count = Math.floor(Math.random() * (maxFlowers - minFlowers + 1)) + minFlowers;
    setFlowerCount(count);

    const newFlowers = [];
    const fieldSize = 420;
    const padding = 10;
    for (let i = 0; i < count; i++) {
      const size = Math.random() * 16 + 18;
      newFlowers.push({
        x: Math.random() * (fieldSize - size - padding * 2) + padding,
        y: Math.random() * (fieldSize - size - padding * 2) + padding,
        size,
        rotation: Math.random() * 360,
        variant: Math.floor(Math.random() * flowerShapes.length),
      });
    }
    setFlowers(newFlowers);
  };

  useEffect(() => {
    if (gameState === "countdown") {
      if (count > 0) {
        timerRef.current = setTimeout(() => setCount(count - 1), 1000);
      } else {
        generateFlowers();
        setGameState("show");
      }
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [gameState, count]);

  useEffect(() => {
    if (gameState === "show") {
      const startTime = Date.now();
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        setShowTime(Math.max(0, 3000 - elapsed));
      }, 50);

      timerRef.current = setTimeout(() => {
        clearInterval(interval);
        setShowTime(0);
        setGameState("guess");
      }, 3000);

      return () => {
        clearInterval(interval);
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }
  }, [gameState]);

  const startGame = () => {
    setRound(1);
    setScore(0);
    setTotalScore(0);
    setUserGuess(150);
    setCount(3);
    setShowTime(0);
    setGameState("countdown");
  };

  const submitGuess = () => {
    const error = Math.abs(userGuess - flowerCount);
    const errorPct = error / flowerCount;
    const roundScore = Math.max(0, Math.round((1 - errorPct) * 100));

    setScore(roundScore);
    setTotalScore((s) => s + roundScore);
    setGameState("result");
  };

  const nextRound = () => {
    if (round >= maxRounds) {
      saveScore("flowers", totalScore);
      window.location.href = "/";
      return;
    }
    setRound((r) => r + 1);
    setUserGuess(150);
    setCount(3);
    setShowTime(0);
    setGameState("countdown");
  };

  const formatTime = (ms: number) => {
    return (Math.max(0, ms) / 1000).toFixed(1);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header showBack gameTitle={`${t.game.flowers.title} (${round}/${maxRounds})`} />

      {gameState === "intro" && (
        <main style={styles.introMain}>
          <div className="card card-flowers" style={styles.introCard}>
            <div style={{ ...styles.cardIcon, background: "var(--bg-surface)" }}>
              <Flower size={40} style={{ color: "var(--accent-flowers-text)" }} />
            </div>
            <h1 style={{ ...styles.gameTitleText, color: "var(--accent-flowers-text)" }}>
              {t.game.flowers.title}
            </h1>
            <p style={styles.introDesc}>
              {language === "ru"
                ? "На экране появятся цветочки. Постарайся запомнить их количество. Чем точнее твой ответ — тем больше очков."
                : "Flowers will appear on screen. Try to remember how many. The more accurate your answer — the more points."}
            </p>
            <div style={styles.rulesList}>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>5</span>
                <span style={styles.ruleText}>{language === "ru" ? "раундов" : "rounds"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>10–300</span>
                <span style={styles.ruleText}>{language === "ru" ? "цветков" : "flowers"}</span>
              </div>
              <div style={styles.ruleItem}>
                <span style={styles.ruleNumber}>3 сек</span>
                <span style={styles.ruleText}>{language === "ru" ? "время" : "time"}</span>
              </div>
            </div>
            <button
              onClick={startGame}
              className="play-btn"
              style={{
                marginTop: "32px",
                background: "var(--accent-flowers-text)",
                color: "#fff",
              }}
            >
              {language === "ru" ? "Начать игру" : "Start game"}
            </button>
          </div>
        </main>
      )}

      {gameState === "countdown" && (
        <main style={styles.gameMain}>
          <div style={styles.countdownBox}>
            <div style={{ ...styles.countdownNumber, color: "var(--accent-flowers-text)" }}>{count}</div>
            <p style={styles.countdownText}>{language === "ru" ? "Приготовься..." : "Get ready..."}</p>
          </div>
        </main>
      )}

      {gameState === "show" && (
        <main style={styles.gameMain}>
          <div className="game-layout game-layout--flowers">
            <div style={styles.flowersBox}>
              <div style={styles.flowersCanvas}>
                {flowers.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      transform: `translate(${f.x}px, ${f.y}px) rotate(${f.rotation}deg)`,
                    }}
                  >
                    <FlowerSVG variant={f.variant} size={f.size} />
                  </div>
                ))}
              </div>
            </div>
            <div className="timer-stack" style={styles.timerBox}>
              <span style={styles.timerLabel}>{language === "ru" ? "Осталось" : "Left"}</span>
              <span style={styles.timerValue}>{formatTime(showTime)}c</span>
            </div>
          </div>
        </main>
      )}

      {gameState === "guess" && (
        <main style={styles.gameMain}>
          <div className="card card-flowers" style={{ ...styles.guessCard, maxWidth: "520px", width: "100%", padding: "40px" }}>
            <p style={styles.questionText}>
              {language === "ru" ? "Сколько цветочков ты видел?" : "How many flowers did you see?"}
            </p>

            <div style={styles.guessControls}>
              <button
                onClick={() => setUserGuess(Math.max(10, userGuess - 1))}
                className="icon-btn"
                style={{ width: "48px", height: "48px" }}
              >
                <Minus size={22} />
              </button>

              <div style={styles.guessDisplay}>
                <input
                  type="number"
                  min="10"
                  max="300"
                  value={userGuess}
                  onChange={(e) =>
                    setUserGuess(Math.min(300, Math.max(10, parseInt(e.target.value) || 10)))
                  }
                  style={{
                    width: "160px",
                    padding: "12px 16px",
                    border: "2px solid var(--border-medium)",
                    borderRadius: "var(--radius-md)",
                    fontSize: "32px",
                    textAlign: "center",
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-heading)",
                    fontWeight: 800,
                  }}
                />
                <span style={styles.guessLabel}>{language === "ru" ? "цветков (10–300)" : "flowers (10–300)"}</span>
              </div>

              <button
                onClick={() => setUserGuess(Math.min(300, userGuess + 1))}
                className="icon-btn"
                style={{ width: "48px", height: "48px" }}
              >
                <Plus size={22} />
              </button>
            </div>

            <div style={{ width: "100%", margin: "24px 0" }}>
              <input
                type="range"
                min="10"
                max="300"
                value={userGuess}
                onChange={(e) => setUserGuess(parseInt(e.target.value))}
                style={{ width: "100%" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "8px", fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--text-tertiary)" }}>
                <span>10</span>
                <span>300</span>
              </div>
            </div>

            <button
              onClick={submitGuess}
              className="play-btn"
              style={{ background: "var(--accent-flowers-text)", color: "#fff", width: "100%" }}
            >
              {t.game.flowers.submit}
            </button>
          </div>
        </main>
      )}

      {gameState === "result" && (
        <main style={styles.gameMain}>
          <div className="card card-flowers" style={styles.resultCard}>
            <div style={styles.resultScore}>
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "64px",
                  color: "var(--accent-flowers-text)",
                }}
              >
                {score}
              </span>
              <span style={styles.resultLabel}>{language === "ru" ? "очков за раунд" : "round pts"}</span>
            </div>

            <div style={styles.resultDetails}>
              <p>
                {language === "ru" ? "Было" : "Was"}: <strong>{flowerCount}</strong>
              </p>
              <p>
                {language === "ru" ? "Твой ответ" : "Your answer"}: <strong>{userGuess}</strong>
              </p>
            </div>

            <div style={styles.totalScore}>
              {language === "ru" ? "Всего очков" : "Total"}: <strong>{totalScore}</strong>
            </div>

            <button
              onClick={nextRound}
              className="play-btn"
              style={{ marginTop: "24px", background: "var(--accent-flowers-text)", color: "#fff" }}
            >
              {round >= maxRounds ? t.game.flowers.finish : t.game.flowers.next}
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
  flowersBox: {
    width: "420px",
    height: "420px",
    background: "#121016",
    borderRadius: "var(--radius-xl)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "var(--shadow-floating)",
    overflow: "hidden",
    flexShrink: 0,
    position: "relative",
    border: "2px solid var(--border-medium)",
  },
  flowersCanvas: {
    position: "absolute",
    inset: 0,
  },
  timerBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    paddingTop: "12px",
    minWidth: "120px",
  },
  timerLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "14px",
    color: "var(--text-tertiary)",
  },
  timerValue: {
    fontFamily: "var(--font-display)",
    fontSize: "54px",
    color: "var(--text-primary)",
  },
  guessCard: {
    padding: "40px",
    maxWidth: "480px",
    width: "100%",
    textAlign: "center",
  },
  questionText: {
    fontFamily: "var(--font-heading)",
    fontWeight: 700,
    fontSize: "20px",
    color: "var(--text-primary)",
    marginBottom: "24px",
  },
  guessControls: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "24px",
    marginBottom: "20px",
  },
  guessDisplay: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },
  guessInput: {
    width: "130px",
    padding: "10px 16px",
    border: "2px solid var(--border-medium)",
    borderRadius: "var(--radius-md)",
    fontSize: "28px",
    textAlign: "center",
    background: "var(--bg-surface)",
    color: "var(--text-primary)",
    fontFamily: "var(--font-display)",
  },
  guessLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-secondary)",
  },
  sliderContainer: {
    marginBottom: "24px",
  },
  slider: {
    width: "100%",
  },
  sliderLabels: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "8px",
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    color: "var(--text-tertiary)",
  },
  resultCard: {
    padding: "48px",
    maxWidth: "440px",
    width: "100%",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  resultScore: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  resultLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "14px",
    color: "var(--text-secondary)",
    marginTop: "4px",
  },
  resultDetails: {
    marginTop: "24px",
    fontFamily: "var(--font-body)",
    fontSize: "16px",
    color: "var(--text-secondary)",
  },
  totalScore: {
    marginTop: "20px",
    padding: "12px 24px",
    background: "var(--bg-surface)",
    borderRadius: "var(--radius-md)",
    border: "1px solid var(--border-subtle)",
    fontFamily: "var(--font-body)",
    fontSize: "16px",
  },
};
