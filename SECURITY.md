# Security policy

This toolkit is intended for local processing. Do not commit real customer data, credentials, database files or exported reports.

For a suspected vulnerability, use GitHub's private vulnerability reporting feature if it is available in the repository's Security tab. Otherwise, open an issue asking for a private contact channel without including exploit details or sensitive data.

The CSV importer validates input and uses parameterized SQL for values. CSV report exports escape text that could be interpreted as spreadsheet formulas. Review any generated files before sharing them.
