import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.vite/**",
      "**/node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "graphify-out/**",
      "Skills/**",
      ".superpowers/**",
      ".impeccable/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    files: [
      "*.config.{js,ts}",
      "shared/**/*.ts",
      "backend/**/*.ts",
      "database/**/*.ts",
      "tests/**/*.ts",
      "frontend/*.config.ts",
    ],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    files: ["frontend/src/ui_components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/pages", "**/pages/**", "**/activities", "**/activities/**"],
              message: "AGENTS.md #2: ui_components/ must never import from pages/ or activities/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["frontend/src/activities/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/pages", "**/pages/**"],
              message: "AGENTS.md #2: activities/ must never import from pages/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["frontend/src/activities/*/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/pages", "**/pages/**"],
              message: "AGENTS.md #2: activities/ must never import from pages/.",
            },
            {
              regex: "^\\.\\./(?!types(?:\\.ts|\\.js)?$|\\.\\./)",
              message:
                "AGENTS.md #2: activity plugins must never import from sibling activity folders.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["frontend/src/activities/*/*/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/pages", "**/pages/**"],
              message: "AGENTS.md #2: activities/ must never import from pages/.",
            },
            {
              regex:
                "^\\.\\./\\.\\./(?!types(?:\\.ts|\\.js)?$|ui_components(?:/|$)|lib(?:/|$)|styles(?:/|$)|offline(?:/|$)|\\.\\./)",
              message:
                "AGENTS.md #2: activity plugins must never import from sibling activity folders.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["backend/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@prisma/client",
              message: "AGENTS.md #3: only database/repository/ may query the database.",
            },
          ],
          patterns: [
            {
              group: [
                "**/database/**",
                "@bijak-ppdk/database/*",
                "@prisma/adapter-*",
                "**/frontend/**",
              ],
              message: "AGENTS.md #3: import repository functions from @bijak-ppdk/database.",
            },
          ],
        },
      ],
    },
  },
  prettier,
);
