"use client";

import Link from "next/link";
import { Flower, Zap, Palette, TriangleRight, ScanEye, ArrowUpRight } from "lucide-react";
import { useLanguage } from "./components/LanguageProvider";
import { Header } from "./components/Header";

export default function Home() {
  const { t } = useLanguage();

  const games = [
    {
      id: "flowers",
      icon: Flower,
      title: t.home.cards.flowers.title,
      description: t.home.cards.flowers.description,
      tag: t.home.cards.flowers.tag,
      cardClass: "card-flowers",
      colorVar: "--accent-flowers-text",
    },
    {
      id: "f1",
      icon: Zap,
      title: t.home.cards.f1.title,
      description: t.home.cards.f1.description,
      tag: t.home.cards.f1.tag,
      cardClass: "card-f1",
      colorVar: "--accent-f1-text",
    },
    {
      id: "color",
      icon: Palette,
      title: t.home.cards.color.title,
      description: t.home.cards.color.description,
      tag: t.home.cards.color.tag,
      cardClass: "card-color",
      colorVar: "--accent-color-text",
    },
    {
      id: "angle",
      icon: TriangleRight,
      title: t.home.cards.angle.title,
      description: t.home.cards.angle.description,
      tag: t.home.cards.angle.tag,
      cardClass: "card-angle",
      colorVar: "--accent-angle-text",
    },
    {
      id: "spot",
      icon: ScanEye,
      title: t.home.cards.spot.title,
      description: t.home.cards.spot.description,
      tag: t.home.cards.spot.tag,
      cardClass: "card-spot",
      colorVar: "--accent-spot-text",
    },
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative" }}>
      {/* Background radial orbs */}
      <div className="bg-orbs">
        <div className="bg-orb bg-orb--1" />
        <div className="bg-orb bg-orb--2" />
        <div className="bg-orb bg-orb--3" />
      </div>

      <Header />

      <main className="main" style={{ position: "relative", zIndex: 1 }}>
        <section className="hero">
          <span className="hero-label">{t.home.heroLabel}</span>
          <h1 className="hero-title">{t.home.heroTitle}</h1>
          <p className="hero-subtitle">{t.home.heroSubtitle}</p>
        </section>

        <section className="cards-grid">
          {games.map((game) => (
            <Link
              key={game.id}
              href={`/game/${game.id}`}
              className={`card ${game.cardClass}`}
            >
              <div className="card-icon">
                <game.icon size={24} style={{ color: `var(${game.colorVar})` }} />
              </div>
              <h3 className="card-title" style={{ color: `var(${game.colorVar})` }}>
                {game.title}
              </h3>
              <p className="card-desc">{game.description}</p>
              <span className="card-tag" style={{ color: `var(${game.colorVar})` }}>
                {game.tag}
                <ArrowUpRight size={14} />
              </span>
            </Link>
          ))}
        </section>
      </main>

      <footer className="footer" style={{ position: "relative", zIndex: 1 }}>
        <Link href="/">{t.brand}</Link>
        <span className="footer-divider">·</span>
        <a href="#">{t.footer.about}</a>
        <span className="footer-divider">·</span>
        <a href="#">{t.footer.privacy}</a>
        <span className="footer-divider">·</span>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer">
          {t.footer.github}
        </a>
      </footer>
    </div>
  );
}
