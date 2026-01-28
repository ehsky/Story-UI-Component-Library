module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true
  },
  overrides: [
    {
      files: ["**/lwc/**/*.test.js"],
      env: {
        jest: true,
        node: true
      },
      rules: {
        "@lwc/lwc/no-unexpected-wire-adapter-usages": "off"
      }
    },
    {
      files: ["eslint.config.js", "jest.config.js"],
      env: {
        node: true
      }
    }
  ]
};
