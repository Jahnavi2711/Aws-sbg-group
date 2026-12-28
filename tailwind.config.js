/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#0B0F17",
          900: "#121824",
          850: "#182132",
          800: "#202B3F",
        },
        aws: {
          orange: "#FF9900",
          amber: "#F59E0B",
          blue: "#4F8FF7",
          cyan: "#60A5FA",
          purple: "#6366F1",
          violet: "#818CF8",
          emerald: "#10B981",
        },
      },
      fontFamily: {
        display: ['"Manrope"', '"Inter"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 14px 36px -10px rgba(15, 23, 42, 0.75)",
        "glow-orange": "0 4px 16px -2px rgba(255, 153, 0, 0.24)",
      },
    },
  },
  plugins: [],
};
