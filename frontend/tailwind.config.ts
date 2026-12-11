import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: "#0F172A",
          indigo: "#4F46E5",
          purple: "#7C3AED",
          surface: "#F8FAFC",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
