/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          base: "var(--color-brand-base)",
          surface: "var(--color-brand-surface)",
          card: "var(--color-brand-card)",
          overlay: "var(--color-brand-overlay)",
          border: "var(--color-brand-border)",
          DEFAULT: "var(--color-brand)",
          hover: "var(--color-brand-hover)",
          glow: "var(--color-brand-glow)",
        },
        status: {
          online: "var(--color-status-online)",
          offline: "var(--color-status-offline)",
          sudo: "var(--color-status-sudo)",
        },
      },
    },
  },
  plugins: [],
};
