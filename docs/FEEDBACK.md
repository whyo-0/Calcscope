# CalcScope Feedback Workflow

## Privacy

Feedback export is local and produces JSON only. It does not upload data, collect analytics or include API keys. The user decides whether to share the file.

## Required report fields

- Category
- Reproduction details
- Active laboratory
- Project configuration
- Created-at timestamp
- Status

## Triage workflow

1. Reproduce the reported behavior.
2. Identify the exact source and parameter values.
3. Classify it as a calculation defect, UI defect, documentation defect or unsupported behavior.
4. Implement the fix or clarify the limitation.
5. Add an independent regression test.
6. Run existing suites.
7. Update `CHANGELOG.md` and `VALIDATION.md`.
