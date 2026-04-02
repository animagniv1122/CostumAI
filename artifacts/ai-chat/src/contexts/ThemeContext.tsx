import React, { createContext, useContext, useState, useEffect } from "react";
import type { Theme } from "@workspace/api-client-react";

interface ThemeContextType {
  currentTheme: Theme | null;
  applyTheme: (theme: Theme) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentTheme, setCurrentTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const existingStyle = document.getElementById("costumai-theme-style");
    if (existingStyle) existingStyle.remove();
    const existingDecorations = document.getElementById("costumai-decorations");
    if (existingDecorations) existingDecorations.remove();

    if (!currentTheme) {
      document.body.style.background = "";
      document.body.style.color = "";
      document.body.style.imageRendering = "";
      document.body.style.fontFamily = "";
      return;
    }

    const backgroundValue = currentTheme.imageUrl
      ? `linear-gradient(rgba(0,0,0,0.72), rgba(0,0,0,0.82)), url('${currentTheme.imageUrl}') center/cover fixed`
      : currentTheme.backgroundCSS;

    const styleEl = document.createElement("style");
    styleEl.id = "costumai-theme-style";
    styleEl.innerHTML = `
      :root {
        --gold-primary: ${currentTheme.primaryColor};
        --input-border: ${currentTheme.inputBorderColor};
        --input-glow: ${currentTheme.inputGlowColor};
        --user-msg-bg: ${currentTheme.userMessageColor};
        --ai-msg-bg: ${currentTheme.aiBubbleColor};
      }
      body {
        background: ${backgroundValue} !important;
        background-attachment: fixed !important;
        color: ${currentTheme.textColor} !important;
        ${currentTheme.pixelated ? "image-rendering: pixelated !important;" : ""}
        ${currentTheme.fontFamily ? `font-family: ${currentTheme.fontFamily} !important;` : ""}
      }
      .theme-user-msg {
        background: ${currentTheme.userMessageColor} !important;
        border-color: ${currentTheme.primaryColor}40 !important;
      }
      .theme-ai-msg {
        background: ${currentTheme.aiBubbleColor} !important;
      }
      .theme-input-border {
        border-color: ${currentTheme.inputBorderColor}60 !important;
      }
      .decoration-float {
        position: absolute;
        animation: floatDec 6s ease-in-out infinite;
        opacity: 0.25;
        user-select: none;
        pointer-events: none;
        font-size: 2rem;
      }
      @keyframes floatDec {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        50% { transform: translateY(-18px) rotate(8deg); }
      }
      ${currentTheme.overlayCSS || ""}
    `;
    document.head.appendChild(styleEl);

    if (currentTheme.pixelated) {
      document.body.style.fontFamily = "monospace";
    }

    if (currentTheme.decorations && currentTheme.decorations.length > 0) {
      const container = document.createElement("div");
      container.id = "costumai-decorations";
      container.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden;";

      currentTheme.decorations.forEach((dec) => {
        const el = document.createElement("div");
        el.className = "decoration-float";
        el.textContent = dec;
        el.style.left = `${Math.random() * 90 + 5}vw`;
        el.style.top = `${Math.random() * 90 + 5}vh`;
        el.style.animationDelay = `${Math.random() * 3}s`;
        el.style.animationDuration = `${Math.random() * 3 + 4}s`;
        el.style.fontSize = `${Math.random() * 1.5 + 1.5}rem`;
        container.appendChild(el);
      });
      document.body.appendChild(container);
    }
  }, [currentTheme]);

  return (
    <ThemeContext.Provider
      value={{
        currentTheme,
        applyTheme: (theme) => setCurrentTheme(theme),
        resetTheme: () => setCurrentTheme(null),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
