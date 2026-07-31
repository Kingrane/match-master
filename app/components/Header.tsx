"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX, Sun, Moon, User, ArrowLeft } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";

interface HeaderProps {
  showBack?: boolean;
  gameTitle?: string;
}

export function Header({ showBack = false, gameTitle }: HeaderProps) {
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [sound, setSound] = useState(true);

  useEffect(() => {
    const savedSound = localStorage.getItem("glazik_sound");
    if (savedSound !== null) {
      setSound(savedSound === "true");
    }
  }, []);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    localStorage.setItem("glazik_sound", String(next));
  };

  const navLinks = [
    { label: t.nav.flowers, href: "/game/flowers" },
    { label: t.nav.f1, href: "/game/f1" },
    { label: t.nav.color, href: "/game/color" },
    { label: t.nav.angle, href: "/game/angle" },
    { label: t.nav.spot, href: "/game/spot" },
  ];

  return (
    <header className="top-bar">
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        {showBack ? (
          <Link href="/" className="exit-btn" aria-label={t.actions.exit}>
            <ArrowLeft size={18} />
          </Link>
        ) : null}
        <Link href="/" className="brand">
          glazik
        </Link>
        {gameTitle && <span className="game-header-badge">{gameTitle}</span>}
      </div>

      {!showBack && (
        <nav className="nav">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link"
                aria-current={isActive ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="icon-buttons">
        <button
          onClick={toggleSound}
          className="icon-btn"
          aria-label={sound ? t.actions.soundOff : t.actions.soundOn}
          title={sound ? t.actions.soundOff : t.actions.soundOn}
        >
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>

        <button
          onClick={toggleTheme}
          className="icon-btn"
          aria-label={theme === "dark" ? t.actions.lightTheme : t.actions.darkTheme}
          title={theme === "dark" ? t.actions.lightTheme : t.actions.darkTheme}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <Link
          href="/profile"
          className="icon-btn"
          aria-label={t.actions.profile}
          title={t.actions.profile}
        >
          <User size={18} />
        </Link>
      </div>
    </header>
  );
}
