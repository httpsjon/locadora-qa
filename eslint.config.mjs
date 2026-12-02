export default [
    {
      files: ["src/**/*.js"],
      rules: {
        "complexity": ["warn", 10],
        "no-unused-vars": "error",
        "no-console": "warn"
      }
    }
  ];