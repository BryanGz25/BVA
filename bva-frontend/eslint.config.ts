import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import angular from 'angular-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage', '.angular', 'src/config/env.generated.ts'] },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'bva', style: 'camelCase' }],
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'bva', style: 'kebab-case' }],
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^(_|[A-Z])' }],
      // Seguridad: nada de HTML crudo ni eval.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-restricted-syntax': [
        'error',
        { selector: "AssignmentExpression[left.property.name='innerHTML']", message: 'No asigne innerHTML.' },
        { selector: "CallExpression[callee.property.name=/^bypassSecurityTrust/]", message: 'No omita el saneamiento de Angular.' },
      ],
    },
  },
  {
    // Entradas con alias `as` (etiqueta HTML) y salidas `toggle`/`reset`: nombres elegidos a propósito.
    files: ['src/components/clientSite/preview-zone.ts', 'src/components/ui/section-heading.ts', 'src/components/blankPreview/blocks/*.ts'],
    rules: { '@angular-eslint/no-input-rename': 'off', '@angular-eslint/no-output-native': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
  {
    files: ['**/*.test.ts', 'src/test/**', 'eslint.config.ts', 'build/**'],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
    rules: { '@angular-eslint/component-selector': 'off', '@typescript-eslint/no-explicit-any': 'off' },
  },
)
