import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**", "**/coverage/**", "**/.wrangler/**", "**/playwright-report/**", "**/test-results/**", "spikes/**"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ["apps/bff/**/*.ts", "apps/e2e/**/*.ts", "apps/pipeline/**/*.ts", "packages/**/*.ts", "*.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ["apps/web/**/*.tsx"],
    ...jsxA11y.flatConfigs.strict,
  },
  {
    files: ["apps/web/src/map/NeighbourhoodMap.tsx"],
    rules: {
      "jsx-a11y/no-noninteractive-element-interactions": "off",
      "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["application"], tags: [] }],
    },
  },
  {
    files: ["apps/web/src/chart/TrendChart.tsx", "apps/web/src/pages/NeighbourhoodTable.tsx", "apps/web/src/pages/RankingPage.tsx"],
    rules: {
      "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["region"], tags: [] }],
    },
  },
);
