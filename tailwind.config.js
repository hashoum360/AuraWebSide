/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html'],
  theme: {
    extend: {
      colors: {
        aura: {
          green: '#1B4332',
          greenDark: '#122E22',
          orange: '#A34B31',
          orangeDark: '#823A27',
          cream: '#FAF7F2',
          sand: '#EFE9DF',
          ink: '#1F2421',
          muted: '#5C6660',
        },
      },
      fontFamily: {
        ar: ['Cairo', 'Inter', 'sans-serif'],
        en: ['Inter', 'Cairo', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
