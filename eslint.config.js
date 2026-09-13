import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: [".cargo-home", "dist", "release", "release-*", "server/dist", "node_modules", "src-tauri", "src-tauri/target"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }]
    }
  },
  {
    languageOptions: {
      globals: {
        AudioContext: "readonly",
        WebSocket: "readonly",
        console: "readonly",
        crypto: "readonly",
        document: "readonly",
        window: "readonly"
      }
    }
  },
  {
    files: ["electron/**/*.cjs"],
    rules: {
      "@typescript-eslint/no-require-imports": "off"
    },
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        __dirname: "readonly",
        console: "readonly",
        crypto: "readonly",
        process: "readonly",
        require: "readonly",
        URL: "readonly"
      }
    }
  }
);
