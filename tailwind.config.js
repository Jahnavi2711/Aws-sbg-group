/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#030612",
          900: "#060B1A",
          850: "#0A1128",
          800: "#0F1734",
        },
        aws: {
          orange: "#FF9900",
          amber: "#FFB84D",
          blue: "#00D4FF",
          cyan: "#38BDF8",
          purple: "#8B5CF6",
          violet: "#A855F7",
          emerald: "#34D399",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px rgba(0, 212, 255, 0.16)",
        "glow-orange": "0 0 36px rgba(255, 153, 0, 0.24)",
      },
    },
  },
  plugins: [],
};
