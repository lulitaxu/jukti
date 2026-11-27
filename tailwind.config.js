module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: "#B91C1C",
          dark: "#991B1B",
          soft: "#FEF2F2"
        },
        ink: "#1C1917"
      },
      fontFamily: {
        display: ["Georgia", "'Times New Roman'", "serif"],
        body: ["system-ui", "-apple-system", "'Segoe UI'", "Roboto", "'Noto Sans Bengali'", "sans-serif"]
      }
    }
  },
  plugins: []
};
