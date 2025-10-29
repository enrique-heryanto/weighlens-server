module.exports = {
  // Specifies the parser for TypeScript
  parser: '@typescript-eslint/parser', 
  parserOptions: {
    // Specifies the ECMAScript version and module usage
    ecmaVersion: 2020,
    sourceType: 'module',
    // Enables type-aware linting rules
    project: './tsconfig.json', 
  },
  // Defines the environment, enabling global variables for Node.js and ES2021
  env: {
    node: true,
    es2021: true,
  },
  // Extends recommended rule sets
  extends: [
    // Base ESLint recommended rules
    'eslint:recommended',
    // Recommended rules from the TypeScript ESLint plugin
    'plugin:@typescript-eslint/recommended',
    // Turns off ESLint rules that conflict with Prettier
    'prettier', 
    // Integrates Prettier rules into ESLint
    'plugin:prettier/recommended',
  ],
  plugins: [
    // Lists the plugins used
    '@typescript-eslint', 
    'prettier'
  ],
  // Custom rules can be added here
  rules: {
    // Example: Disallow the use of 'any' type
    '@typescript-eslint/no-explicit-any': 'warn',
    // Enforces Prettier formatting as an ESLint rule
    'prettier/prettier': 'error', 
  },
  // Tells ESLint this is the root of the project
  root: true, 
};