import js from "@eslint/js";
import eslintPluginPrettier from "eslint-plugin-prettier/recommended";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

export default [
  {
    ignores: [
      "**/.git/**",
      "**/.idea/**",
      "**/.vite/**",
      "**/dist/**",
      "**/node_modules/**",
      "src/routeTree.gen.js",
    ],
  },
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },
  {
    files: ["*.config.js", "vite.config.js"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["src/**/*.jsx"],
    rules: {
      // Core ESLint does not count JSX element names as variable references.
      "no-unused-vars": "off",
      "react-refresh/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
          allowExportNames: [
            "AuthProvider",
            "Form",
            "badgeVariants",
            "buttonVariants",
            "emptyStudentForm",
            "homeForRole",
            "navigationMenuTriggerStyle",
            "teacherHistoryQuery",
            "toggleVariants",
            "useAuth",
            "useConfirm",
            "useFormField",
            "useSidebar",
            "useTeacherHistory",
          ],
        },
      ],
    },
  },
  eslintPluginPrettier,
];
