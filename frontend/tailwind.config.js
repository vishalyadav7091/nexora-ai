/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#070A10",
        side: "#0A0E16",
        panel: "#101723",
        raised: "#172033",
        line: "#1D2840",
        ink: "#E4EBF7",
        mute: "#7F90AB",
        dim: "#53627C",
        accent: "#4FD1E8",
        danger: "#F0707A",
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
