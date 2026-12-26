# Contributing

Corrections to prices and limits are the most useful contribution.

## Fix a fact

1. Change it on the page and in [`data/facts.csv`](data/facts.csv).
2. Add the source link and today's date.
3. Label it `official` if the company says it, or `reported` if another website says it.
4. Run `node scripts/check.mjs`. It needs Node.js and nothing else.
5. Open a pull request.

## Add a comparison

Copy an existing page in [`comparisons/`](comparisons/) and keep the same headings. Then link it from the README.

## Writing rules

- Put the verdict first, in one or two sentences.
- Write for someone opening their first store. Explain any term that is not in the [glossary](GLOSSARY.md).
- Say when the other choice is better.
- Use your own words. Do not copy text from other websites.
- No affiliate links or advertising.
