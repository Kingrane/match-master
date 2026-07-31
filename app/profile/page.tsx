"use client";

import { useState, useEffect } from "react";
import { User, Trophy, Clock, Edit2, Check } from "lucide-react";
import { useLanguage } from "../components/LanguageProvider";
import { Header } from "../components/Header";

interface ProfileData {
  nickname: string;
  bestScores: {
    flowers: number;
    f1: number;
    color: number;
    angle: number;
    spot: number;
  };
  lastRuns: {
    game: string;
    score: number;
    date: string;
  }[];
}

export default function Profile() {
  const { t, language } = useLanguage();
  const [data, setData] = useState<ProfileData>({
    nickname: language === "ru" ? "Игрок" : "Player",
    bestScores: { flowers: 0, f1: 0, color: 0, angle: 0, spot: 0 },
    lastRuns: [],
  });
  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("glazik-profile");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      setData({
        nickname: parsed.nickname || (language === "ru" ? "Игрок" : "Player"),
        bestScores: { flowers: 0, f1: 0, color: 0, angle: 0, spot: 0, ...(parsed.bestScores ?? {}) },
        lastRuns: Array.isArray(parsed.lastRuns) ? parsed.lastRuns : [],
      });
      setNickname(parsed.nickname || "");
    } catch {}
  }, [language]);

  const saveNickname = () => {
    const newData = { ...data, nickname: nickname || (language === "ru" ? "Игрок" : "Player") };
    setData(newData);
    localStorage.setItem("glazik-profile", JSON.stringify(newData));
    setEditing(false);
  };

  const totalBest =
    data.bestScores.flowers +
    data.bestScores.f1 +
    data.bestScores.color +
    data.bestScores.angle +
    data.bestScores.spot;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header showBack gameTitle={t.profile.title} />

      <main style={styles.main}>
        <div style={styles.profileCard}>
          <div style={styles.avatar}>
            <User size={44} style={{ color: "var(--text-secondary)" }} />
          </div>

          {editing ? (
            <div style={styles.editName}>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                style={styles.nameInput}
                placeholder={language === "ru" ? "Введи имя" : "Enter name"}
                autoFocus
              />
              <button onClick={saveNickname} className="btn-primary" style={{ padding: "8px 16px" }}>
                <Check size={16} />
                {t.profile.save}
              </button>
            </div>
          ) : (
            <div style={styles.nameRow} onClick={() => setEditing(true)}>
              <h2 style={styles.nickname}>{data.nickname}</h2>
              <span style={styles.editHint}>
                <Edit2 size={12} />
                {language === "ru" ? "изменить" : "edit"}
              </span>
            </div>
          )}
        </div>

        <div style={styles.statsSection}>
          <h3 style={styles.sectionTitle}>
            <Trophy size={20} style={{ color: "#EAB308" }} />
            {t.profile.bestScores}
          </h3>

          <div style={styles.statsGrid}>
            <div className="card card-flowers" style={styles.statCard}>
              <span style={styles.statLabel}>{t.nav.flowers}</span>
              <span style={styles.statValue}>{data.bestScores.flowers}</span>
            </div>

            <div className="card card-f1" style={styles.statCard}>
              <span style={styles.statLabel}>{t.nav.f1}</span>
              <span style={styles.statValue}>{data.bestScores.f1}</span>
            </div>

            <div className="card card-color" style={styles.statCard}>
              <span style={styles.statLabel}>{t.nav.color}</span>
              <span style={styles.statValue}>{data.bestScores.color}</span>
            </div>

            <div className="card card-angle" style={styles.statCard}>
              <span style={styles.statLabel}>{t.nav.angle}</span>
              <span style={styles.statValue}>{data.bestScores.angle}</span>
            </div>

            <div className="card card-spot" style={styles.statCard}>
              <span style={styles.statLabel}>{t.nav.spot}</span>
              <span style={styles.statValue}>{data.bestScores.spot}</span>
            </div>

            <div
              style={{
                ...styles.statCard,
                background: "var(--bg-surface)",
                border: "2px solid var(--text-primary)",
              }}
            >
              <span style={{ ...styles.statLabel, color: "var(--text-primary)", fontWeight: 700 }}>
                {language === "ru" ? "Всего" : "Total"}
              </span>
              <span style={{ ...styles.statValue, color: "var(--text-primary)" }}>{totalBest}</span>
            </div>
          </div>
        </div>

        {data.lastRuns.length > 0 ? (
          <div style={styles.historySection}>
            <h3 style={styles.sectionTitle}>
              <Clock size={20} style={{ color: "var(--text-secondary)" }} />
              {t.profile.lastRuns}
            </h3>

            <div style={styles.historyList}>
              {data.lastRuns.slice(0, 10).map((run, i) => (
                <div key={i} style={styles.historyItem}>
                  <span style={styles.historyGame}>{run.game}</span>
                  <span style={styles.historyScore}>
                    {run.score} {language === "ru" ? "очков" : "pts"}
                  </span>
                  <span style={styles.historyDate}>{run.date}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={styles.emptyState}>
            {language === "ru" ? "Пока нет сыгранных игр. Начни играть!" : "No games played yet. Start playing!"}
          </div>
        )}
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  main: {
    flex: 1,
    maxWidth: "640px",
    width: "100%",
    margin: "0 auto",
    padding: "48px var(--page-padding)",
    position: "relative",
    zIndex: 1,
  },
  profileCard: {
    background: "var(--bg-surface)",
    border: "1.5px solid var(--border-medium)",
    borderRadius: "var(--radius-xl)",
    padding: "32px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    boxShadow: "var(--shadow-card)",
  },
  avatar: {
    width: "80px",
    height: "80px",
    borderRadius: "var(--radius-full)",
    background: "var(--bg-overlay)",
    border: "2px solid var(--border-medium)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginTop: "16px",
    cursor: "pointer",
    gap: "4px",
  },
  nickname: {
    fontFamily: "var(--font-heading)",
    fontWeight: 800,
    fontSize: "26px",
    color: "var(--text-primary)",
    margin: 0,
  },
  editHint: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    fontFamily: "var(--font-body)",
    fontSize: "12px",
    fontWeight: 600,
    color: "var(--text-tertiary)",
  },
  editName: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginTop: "16px",
  },
  nameInput: {
    padding: "8px 16px",
    border: "1.5px solid var(--border-medium)",
    borderRadius: "var(--radius-md)",
    fontSize: "16px",
    background: "var(--bg-surface)",
    color: "var(--text-primary)",
    textAlign: "center",
  },
  statsSection: {
    marginTop: "40px",
  },
  sectionTitle: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontFamily: "var(--font-heading)",
    fontWeight: 700,
    fontSize: "20px",
    color: "var(--text-primary)",
    marginBottom: "16px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "16px",
  },
  statCard: {
    minHeight: "100px",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "var(--radius-lg)",
    cursor: "default",
  },
  statLabel: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    fontWeight: 600,
    color: "var(--card-text, var(--text-secondary))",
  },
  statValue: {
    fontFamily: "var(--font-display)",
    fontSize: "32px",
    lineHeight: "1.1",
    color: "var(--card-text, var(--text-primary))",
    marginTop: "4px",
  },
  historySection: {
    marginTop: "40px",
  },
  historyList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  historyItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 20px",
    background: "var(--bg-surface)",
    border: "1.5px solid var(--border-subtle)",
    borderRadius: "var(--radius-md)",
    boxShadow: "var(--shadow-sm)",
  },
  historyGame: {
    fontFamily: "var(--font-body)",
    fontWeight: 700,
    fontSize: "15px",
    color: "var(--text-primary)",
  },
  historyScore: {
    fontFamily: "var(--font-heading)",
    fontWeight: 700,
    fontSize: "15px",
    color: "var(--text-primary)",
  },
  historyDate: {
    fontFamily: "var(--font-body)",
    fontSize: "13px",
    color: "var(--text-tertiary)",
  },
  emptyState: {
    textAlign: "center",
    padding: "48px 0",
    fontFamily: "var(--font-body)",
    fontSize: "15px",
    color: "var(--text-tertiary)",
  },
};
