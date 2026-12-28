/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#0E131B",
          900: "#141B26",
          850: "#1A2332",
          800: "#222D40",
        },
        aws: {
          orange: "#F43CFF",
          amber: "#D946EF",
          blue: "#5B8DEF",
          cyan: "#818CF8",
          purple: "#9333EA",
          violet: "#A855F7",
          emerald: "#10B981",
        },
      },
      fontFamily: {
        display: ['"Manrope"', '"Inter"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 16px 38px -12px rgba(147, 51, 234, 0.25)",
        "glow-orange": "0 4px 18px -2px rgba(244, 60, 255, 0.3)",
      },
    },
  },
  plugins: [],
};
