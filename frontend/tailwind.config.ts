import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      colors: {
        ink: "#111827",
        muted: "#64748b",
        line: "#dbe3ea",
        surface: "#f7f9fb",
        brand: {
          50: "#ecfeff",
          100: "#cffafe",
          500: "#06b6d4",
          600: "#0891b2",
          700: "#0e7490"
        },
        mint: {
          500: "#10b981",
          600: "#059669"
        },
        amberx: "#f59e0b",
        danger: "#ef4444"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(15, 23, 42, 0.08)",
        glow: "0 24px 80px rgba(6, 182, 212, 0.18)"
      },
      animation: {
        "fade-in": "fadeIn 500ms ease both",
        "slide-up": "slideUp 500ms ease both",
        "pulse-soft": "pulseSoft 2.8s ease-in-out infinite"
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" }
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        },
        pulseSoft: {
          "0%, 100%": { transform: "scale(1)", opacity: "0.9" },
          "50%": { transform: "scale(1.02)", opacity: "1" }
        }
      }
    }
  },
  plugins: []
} satisfies Config;
