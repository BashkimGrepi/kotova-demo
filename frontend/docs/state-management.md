# State Management

## Overview

The frontend uses TanStack Query for server state and React hooks for local application state. A separate global state management library is not required.

## State Responsibilities

| State | Management |
|---|---|
| Weekly planning data | TanStack Query |
| API request and mutation states | TanStack Query |
| Selected planning week | React state |
| Optimization preview | React state |
| Active planning operation | React state |
| Operation lock | React ref |
| User feedback and dialogs | React state |

## Server State

Planning data is fetched and cached through `usePlanningBoard.ts`.

Query keys are centralized in `planningKeys.ts`, allowing consistent cache management and invalidation.

After successful write operations, planning data is refreshed to reflect the persisted backend state.

## Application Orchestration

The `usePlanningPage.ts` hook coordinates planning operations, state transitions, and user interactions.

Supported operation states:

- `idle`
- `optimizing`
- `applying`
- `resetting`

A synchronous operation lock prevents overlapping operations within the planning page.

## Optimization Preview

Optimization proposals are maintained separately from persisted planning data.

```mermaid
flowchart TD
    A[Planning State] --> B[Run Optimization]
    B --> C[Preview]
    C --> D[Apply]
    C --> E[Discard]
    D --> F[Refresh Planning Data]
    F --> A
    E --> A
```

Preview calculations do not modify the original planning data or persist assignments.

The preview is checked against the selected planning week and the planning data update timestamp to detect outdated results.

## Design Decisions

- Keep server state and local state separate.
- Avoid duplicating server data unnecessarily.
- Prevent conflicting operations within the interface.
- Keep optimization proposals separate from persisted assignments.
- Centralize planning orchestration in a dedicated custom hook.