import type { Config } from 'tailwindcss'
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors: { forest: '#14532d', leaf: '#16a34a' } } },
  plugins: [],
} satisfies Config
