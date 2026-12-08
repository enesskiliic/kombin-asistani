import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'playwright-report', 'test-results']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // { user_id, ...rest } gibi alan ayıklama kalıplarına izin ver
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // Bağlam dosyası hem sağlayıcıyı hem useAuth kancasını dışa aktarır
      'react-refresh/only-export-components': ['warn', { allowExportNames: ['useAuth', 'NAV_ITEMS'] }],
      // React Compiler önerileri: hata değil uyarı olarak göster
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
    },
  },
  {
    files: ['playwright.config.js', 'e2e/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
])
