# Testing

## Overview

The frontend uses Vitest and React Testing Library to verify utility functions, error handling, preview calculations, and UI component behavior.

Tests are located alongside the functionality they verify.

## Testing Tools

| Tool | Purpose |
|---|---|
| Vitest | Test execution and assertions |
| React Testing Library | Component testing |
| jsdom | Browser environment simulation |
| jest-dom | DOM-specific assertions |

## Test Areas

| Area | Test Files |
|---|---|
| API error handling | `errors.test.ts`, `operationErrors.test.ts` |
| Optimization preview | `preview.test.ts` |
| Operation feedback | `operationFeedback.test.ts` |
| UI feedback | `OperationFeedbackBanner.test.tsx`, `StalePreviewBanner.test.tsx` |
| Planning board states | `PlanningBoardEmpty.test.tsx`, `PlanningBoardOffline.test.tsx` |
| Date and duration utilities | `dates.test.ts`, `duration.test.ts` |
| Test environment | `setup.test.tsx` |

## Running Tests

Run the following commands from the `frontend/` directory.

Run all tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run a specific test file:

```bash
npm test -- src/api/errors.test.ts
```

## Code Quality

```bash
npm run lint
npm run build
```

ESLint checks code quality, while the build process verifies that the application can be compiled and bundled successfully.

## Continuous Integration

GitHub Actions automates frontend verification through:

- Dependency installation.
- Linting.
- Automated tests.
- Production build.

## Testing Principles

- Test behavior rather than implementation details.
- Cover normal operations and relevant error scenarios.
- Keep tests independent and repeatable.
- Verify that preview calculations preserve original planning data.
- Prevent regressions when refactoring application logic.