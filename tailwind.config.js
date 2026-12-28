/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#09090B",
          900: "#141417",
          850: "#18181B",
          800: "#27272A",
        },
        aws: {
          orange: "#FF9900",
          amber: "#FFC080",
          blue: "#AD5CFF",
          cyan: "#C084FC",
          purple: "#9A42F5",
          violet: "#AD5CFF",
          emerald: "#00BB7F",
        },
      },
      fontFamily: {
        display: ['"Inter"', "-apple-system", "BlinkMacSystemFont", '"SF Pro Display"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "-apple-system", "BlinkMacSystemFont", '"SF Pro Text"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', '"SF Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 16px 38px -12px rgba(173, 92, 255, 0.22)",
        "glow-orange": "0 6px 20px -4px rgba(154, 66, 245, 0.42)",
      },
    },
  },
  plugins: [],
};
