import type { Config } from "tailwindcss";
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: {
      cream: { 50: "#FFFCF7", 100: "#FBF5EA", 200: "#F3E9D6" },
      terracotta: { 400: "#E2725B", 500: "#CC5A43", 600: "#B04632" },
      coral: { 400: "#FF8A73", 500: "#F9694F" },
      mint: { 100: "#DDF5E8", 500: "#2FB67C", 600: "#1F9A65" },
      violet: { 100: "#E8E5FF", 500: "#6C5CE7", 600: "#5647C9" },
      amber: { 100: "#FFF0D2", 500: "#F5A524", 600: "#D98A0B" },
      ink: { 900: "#2A1F1A", 700: "#5A4A40", 500: "#8C7B6F" },
    },
    fontFamily: { display: ["Georgia", "ui-serif", "serif"], sans: ["ui-sans-serif", "system-ui", "sans-serif"] },
    boxShadow: { soft: "0 10px 30px -12px rgba(176,70,50,.25)" },
  } },
  plugins: [],
};
export default config;
