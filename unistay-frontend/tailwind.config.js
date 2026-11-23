/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: "#372F8C",
        accent: "#EF476F",
        verified: { DEFAULT: "#0F9D8D", dark: "#0A6B60" },
        surface: "#F7F7F5",
        ink: "#1A1A18",
      },
      fontFamily: {
        heading: ['"Space Grotesk"', "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
      borderRadius: { card: "12px" },
    },
  },
  plugins: [],
};