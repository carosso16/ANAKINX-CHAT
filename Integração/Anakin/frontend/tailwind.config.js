module.exports = {
  content: ["./**/*.html", "./assets/js/**/*.js"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Poppins", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        "sith-bg": "#050509",
        "sith-panel": "#0b0b12",
        "sith-border": "#2c0f13",
        "sith-red": "#ff1744",
        "sith-red-soft": "#ff4569",
        "sith-red-dark": "#b00020",
      },
      boxShadow: {
        "sith-glow": "0 0 25px rgba(255, 23, 68, 0.65)",
      },
      keyframes: {
        "sith-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 rgba(255, 23, 68, 0)" },
          "50%": { boxShadow: "0 0 25px rgba(255, 23, 68, 0.8)" },
        },
        "sith-fade-in": {
          "0%": { opacity: 0, transform: "translateY(10px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
      },
      animation: {
        "sith-pulse": "sith-pulse 2.2s infinite",
        "sith-fade-in": "sith-fade-in 0.45s ease-out",
      },
      backgroundImage: {
        "sith-space":
          "radial-gradient(circle at top, rgba(248,250,252,0.12), transparent 55%), radial-gradient(circle at bottom, rgba(248,250,252,0.08), transparent 55%)",
      },
    },
  },
  plugins: [],
};
