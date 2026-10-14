import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'


// https://vite.dev/config/
export default defineConfig({
  theme: {
    extend: {
      colors: {
        'admin-bg': '#F9FAFB',
        'primary-purple': '#6366F1',
      }
    },
  },
  plugins: [react(), tailwindcss(), ],
})
