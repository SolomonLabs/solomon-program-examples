/* eslint-disable */
import js from "@eslint/js";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsparser from "@typescript-eslint/parser";
import prettierConfig from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import prettier from "eslint-plugin-prettier";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default [
    js.configs.recommended,
    // Global ignores
    {
        ignores: ["**/dist/**", "**/build/**", "**/node_modules/**"]
    },
    {
        files: ["**/*.{ts,tsx}"],
        ignores: ["**/*.d.ts", "**/dist/**", "**/build/**", "**/node_modules/**"],
        languageOptions: {
            parser: tsparser,
            parserOptions: {
                ecmaVersion: 2022,
                sourceType: "module",
                project: true
            },
            globals: {
                ...globals.node,
                ...globals.es2022
            }
        },
        plugins: {
            "@typescript-eslint": tseslint,
            react: react,
            "react-hooks": reactHooks,
            prettier: prettier,
            import: importPlugin
        },
        rules: {
            ...tseslint.configs.recommended.rules,
            "linebreak-style": ["error", "unix"],
            "no-case-declarations": "off",
            "no-unused-vars": "off",
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_"
                }
            ],
            "@typescript-eslint/no-explicit-any": "error",
            "@typescript-eslint/no-non-null-assertion": "off",
            "react-hooks/rules-of-hooks": "error",
            "react-hooks/exhaustive-deps": "error",
            "@typescript-eslint/no-empty-interface": "off",
            "@typescript-eslint/no-empty-object-type": [
                "error",
                {
                    allowInterfaces: "always"
                }
            ],
            "react/no-unescaped-entities": "off",
            "import/no-named-as-default-member": "off",
            "import/no-extraneous-dependencies": "error",
            "import/no-cycle": ["error", { maxDepth: 10 }],
            "prettier/prettier": "error",
            "@typescript-eslint/no-require-imports": "error",
            "import/no-unresolved": "off",
            "@typescript-eslint/explicit-function-return-type": "error",
            "import/default": "off",
            eqeqeq: ["error", "always"],
            "no-restricted-syntax": [
                "error",
                {
                    selector:
                        "CallExpression[callee.name='describe'] MemberExpression[object.type='ThisExpression'][property.name='timeout']",
                    message: "Manual timeouts in Mocha tests are not allowed."
                }
            ],
            "@typescript-eslint/prefer-optional-chain": "error",
            "@typescript-eslint/no-floating-promises": "error",
            "@typescript-eslint/await-thenable": "error",
            "@typescript-eslint/prefer-readonly": "error",
            "@typescript-eslint/prefer-for-of": "error",
            "@typescript-eslint/no-unnecessary-condition": "off",
            "@typescript-eslint/switch-exhaustiveness-check": "error",
            "no-console": "off",
            "prefer-const": "error",
            "no-var": "error",
            "object-shorthand": "error",
            "prefer-template": "error",
            "import/order": [
                "error",
                {
                    groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
                    "newlines-between": "always",
                    alphabetize: {
                        order: "asc",
                        caseInsensitive: true
                    }
                }
            ],
            "sort-imports": [
                "error",
                {
                    ignoreCase: true,
                    ignoreDeclarationSort: true,
                    ignoreMemberSort: false
                }
            ],
            // Side effect specific rules
            "no-implicit-globals": "error",
            "import/no-namespace": "off", // Allow namespace imports
            "import/no-unused-modules": "error", // Helps detect unused code
            "@typescript-eslint/no-import-type-side-effects": "error", // Enforce top-level type imports
            "@typescript-eslint/consistent-type-imports": "error", // Enforce consistent type imports
            "@typescript-eslint/consistent-type-exports": "error",
            "@typescript-eslint/no-unsafe-return": "error",
            "@typescript-eslint/prefer-regexp-exec": "error",
            "@typescript-eslint/prefer-ts-expect-error": "error",
            "import/no-deprecated": "warn",
            "import/no-amd": "error",
            "import/no-commonjs": "error",
            "@typescript-eslint/return-await": "error" // Dont return unawaited promises by default accidentally
        },
        settings: {
            "import/resolver": {
                typescript: true,
                node: true
            }
        }
    },
    {
        files: ["**/*.{mjs,js,jsx}"],
        ignores: ["**/*.d.ts", "**/dist/**", "**/build/**", "**/node_modules/**", "**/prettier-config/**"],
        languageOptions: {
            parserOptions: {
                ecmaVersion: 2022,
                sourceType: "module",
                project: true
            },
            ecmaVersion: 2022,
            sourceType: "module",
            globals: {
                node: true,
                es2022: true
            }
        },
        plugins: {
            "@typescript-eslint": tseslint,
            react: react,
            "react-hooks": reactHooks,
            prettier: prettier,
            import: importPlugin
        },
        rules: {
            "linebreak-style": ["error", "unix"],
            "no-case-declarations": "off",
            "no-unused-vars": [
                "error",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_"
                }
            ],
            "react-hooks/rules-of-hooks": "error",
            "react-hooks/exhaustive-deps": "error",
            "react/no-unescaped-entities": "off",
            "import/no-named-as-default-member": "off",
            "import/no-extraneous-dependencies": "error",
            "import/no-cycle": ["error", { maxDepth: 10 }],
            "prettier/prettier": "error",
            "import/no-unresolved": "off",
            "import/default": "off",
            eqeqeq: ["error", "always"],
            "no-console": "off",
            "prefer-const": "error",
            "no-var": "error",
            "object-shorthand": "error",
            "prefer-template": "error",
            "import/order": [
                "error",
                {
                    groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
                    "newlines-between": "always",
                    alphabetize: {
                        order: "asc",
                        caseInsensitive: true
                    }
                }
            ],
            "sort-imports": [
                "error",
                {
                    ignoreCase: true,
                    ignoreDeclarationSort: true,
                    ignoreMemberSort: false
                }
            ],
            // Side effect specific rules
            "no-implicit-globals": "error",
            "import/no-namespace": "off", // Allow namespace imports
            "import/no-unused-modules": "error", // Helps detect unused code
            "import/no-deprecated": "warn",
            "import/no-amd": "error",
            "import/no-commonjs": "error"
        },
        settings: {
            "import/resolver": {
                typescript: true,
                node: true
            }
        }
    },
    // Test files configuration - disable floating promises rule
    {
        files: ["**/*.test.ts", "**/*.spec.ts", "**/tests/**/*.ts"],
        rules: {
            "@typescript-eslint/no-floating-promises": "off",
            "import/no-side-effects": "off", // Tests often have intentional side effects
            "no-console": "off", // Allow console in tests
            // Side effect specific rules
            "no-implicit-globals": "error",
            "import/no-namespace": "off", // Allow namespace imports
            "import/no-unused-modules": "error", // Helps detect unused code
            "@typescript-eslint/no-import-type-side-effects": "error", // Enforce top-level type imports
            "@typescript-eslint/consistent-type-imports": "error", // Enforce consistent type imports
            "@typescript-eslint/consistent-type-exports": "error",
            "@typescript-eslint/no-unsafe-assignment": "off",
            "@typescript-eslint/no-unsafe-member-access": "off",
            "@typescript-eslint/no-unsafe-return": "off",
            "@typescript-eslint/prefer-regexp-exec": "off",
            "@typescript-eslint/prefer-ts-expect-error": "off",
            "import/no-deprecated": "off",
            "import/no-amd": "off",
            "import/no-commonjs": "off",
            "import/order": [
                "error",
                {
                    groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
                    "newlines-between": "always",
                    alphabetize: {
                        order: "asc",
                        caseInsensitive: true
                    }
                }
            ],
            "sort-imports": [
                "error",
                {
                    ignoreCase: true,
                    ignoreDeclarationSort: true,
                    ignoreMemberSort: false
                }
            ]
        }
    },
    prettierConfig
];
