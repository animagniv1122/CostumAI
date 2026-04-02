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
    // Remove old injected styles/decorations
    const existingStyle = document.getElementById("costumai-theme-style");
    if (existingStyle) {
      existingStyle.remove();
    }
    const existingDecorations = document.getElementById("costumai-decorations");
    if (existingDecorations) {
      existingDecorations.remove();
    }

    if (!currentTheme) {
      // Default theme adjustments if needed
      document.body.style.background = "";
      document.body.style.color = "";
      document.body.style.imageRendering = "";
      document.body.style.fontFamily = "";
      return;
    }

    // Inject new theme styles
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
        background: ${currentTheme.backgroundCSS} !important;
        color: ${currentTheme.textColor} !important;
        ${currentTheme.pixelated ? "image-rendering: pixelated !important;" : ""}
        ${currentTheme.fontFamily ? `font-family: ${currentTheme.fontFamily} !important;` : ""}
      }
      ${currentTheme.overlayCSS || ""}
    `;
    document.head.appendChild(styleEl);

    if (currentTheme.pixelated) {
      document.body.style.fontFamily = "monospace";
    }

    // Add decorations
    if (currentTheme.decorations && currentTheme.decorations.length > 0) {
      const container = document.createElement("div");
      container.id = "costumai-decorations";
      container.style.position = "fixed";
      container.style.inset = "0";
      container.style.pointerEvents = "none";
      container.style.zIndex = "0";
      container.style.overflow = "hidden";

      currentTheme.decorations.forEach((dec, i) => {
        const el = document.createElement("div");
        el.className = "decoration-float";
        el.textContent = dec;
        el.style.left = `${Math.random() * 90 + 5}vw`;
        el.style.top = `${Math.random() * 90 + 5}vh`;
        el.style.animationDelay = `${Math.random() * 2}s`;
        el.style.fontSize = `${Math.random() * 2 + 1.5}rem`;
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
