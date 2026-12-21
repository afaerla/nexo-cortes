import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        nexo: {
          navy: "#1F4E79",
          dark: "#0F172A",
          amber: "#D97706",
          graphite: "#334155",
          green: "#15803D",
        },
      },
    },
  },
  plugins: [],
};

export default config;
