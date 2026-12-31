/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          main: '#121417',
          surface: '#1E2229',
          elevated: '#252A34',
        },
        accent: {
          amber: '#F59E0B',
          'amber-muted': '#D97706',
          'amber-tint': '#2B2417',
        },
        ink: {
          primary: '#F3F4F6',
          secondary: '#9CA3AF',
          muted: '#6B7280',
        },
        line: {
          subtle: '#2A2F3A',
          strong: '#384050',
        },
        status: {
          success: '#22C55E',
          danger: '#EF4444',
          info: '#38BDF8',
        },
      },
      fontFamily: {
        arabic: ['"IBM Plex Sans Arabic"', '"Cairo"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
