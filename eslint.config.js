import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'upload/**/*', 'krrssna-g-s/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
