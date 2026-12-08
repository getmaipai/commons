import tseslint from "typescript-eslint";

export default [
  { ignores: ["node_modules/**", "scaffold/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["**/home/**", "**/stack/**", "**/bot/**", "**/catalog/**"], message: "docs-kit imports no product" },
          ],
        },
      ],
    },
  },
];
