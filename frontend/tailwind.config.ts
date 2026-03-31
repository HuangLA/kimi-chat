import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07151b",
        "ink-soft": "#0f2730",
        mist: "#d9f0fb",
        tide: "#78c3c0",
        ember: "#d28c5b",
        cloud: "#89a5b4",
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body: ["IBM Plex Sans", "sans-serif"],
      },
      boxShadow: {
        glow: "0 18px 50px rgba(0, 0, 0, 0.26)",
      },
      keyframes: {
        "fade-rise": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-rise": "fade-rise 500ms ease-out forwards",
      },
    },
  },
  plugins: [],
} satisfies Config;

