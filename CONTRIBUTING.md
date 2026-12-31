# Contributing

Bug reports, documentation fixes and new analytical queries are welcome.

## Report a problem

Open a GitHub issue describing the expected and actual behavior. Include the Node.js version and a minimal synthetic CSV example when relevant. Never attach customer data, credentials or private database files.

## Propose a change

1. Fork the repository and create a branch for the change.
2. Run `npm test`, `npm run build` and `npm run report` from the repository root.
3. Add tests for changed behavior. For a new metric, document its definition and edge cases in `docs/data-format.md`.
4. Open a pull request explaining the problem, approach and verification steps.

For changes to the CSV contract, update the example files and tests together. SQL queries should use explicit ordering when output order matters.
