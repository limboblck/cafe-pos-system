/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        espresso: {
          50: "#fbf9f6",
          100: "#f6f3ee",
          200: "#e6dfd6",
          600: "#6b3f26",
          700: "#55311d",
          900: "#1e1916",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(30, 25, 22, 0.05), 0 10px 28px rgba(30, 25, 22, 0.06)",
      },
    },
  },
  plugins: [],
};
