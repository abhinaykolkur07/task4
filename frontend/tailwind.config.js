/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#1C2B47",
          50: "#EEF1F6",
          100: "#DCE2EB",
          200: "#B4C0D3",
          300: "#8C9EBB",
          400: "#5B7093",
          500: "#334C74",
          600: "#243A5E",
          700: "#1C2B47",
          800: "#141F35",
          900: "#0D1524",
        },
        paper: {
          DEFAULT: "#F5F3ED",
          dim: "#EDEAE1",
          line: "#DAD5C6",
        },
        graphite: "#5B5B53",
        correct: {
          DEFAULT: "#2F7A4D",
          light: "#E4F0E7",
        },
        amber: {
          DEFAULT: "#C08A2E",
          light: "#F5EAD4",
        },
        alert: {
          DEFAULT: "#B23A2E",
          light: "#F6E2DF",
        },
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "rule-lines":
          "repeating-linear-gradient(to bottom, transparent, transparent 27px, #DAD5C6 27px, #DAD5C6 28px)",
      },
    },
  },
  plugins: [],
};
