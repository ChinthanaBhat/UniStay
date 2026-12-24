/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0F766E", dark: "#115E59", soft: "#E6F4F1" },
        accent: { DEFAULT: "#F4694C", 500: "#B83B20" },
        verified: { DEFAULT: "#15803D", dark: "#15803D" },
        surface: { DEFAULT: "#FAF7F2", tint: "#E6F4F1" },
        ink: "#1F2937",
        muted: "#6B7280",
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
        btn: "10px",
      },
    },
  },
  plugins: [],
};
