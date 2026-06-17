import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1d1a1b",
        cream: "#fff9f3",
        coral: "#e85d4a",
        plum: "#69445f",
        sage: "#dce7df",
      },
      boxShadow: {
        card: "0 18px 50px rgba(72, 48, 61, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
