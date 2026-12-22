# Contribute to Tarikh

Found a wrong date? Open an [issue](https://github.com/coreify/tarikh/issues) with the date, the options you passed, what you got and what you expected.

## Set up

You need Node.js 22 or higher to work on the package.

```bash
npm ci --ignore-scripts
npm run ci
```

`npm run ci` checks the code style and types, builds the package and runs the tests.

## Before you open a pull request

- Add a test for what you changed.
- Run the tests in another time zone too, for example `TZ=America/New_York npm test`. GitHub runs them in four.
- Add a line to `CHANGELOG.md` when users will notice the change.
- README code examples are run by the tests, so keep the result comment under each one exact.
