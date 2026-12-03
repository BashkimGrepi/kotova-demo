# Frontend Architecture

## Overview

The frontend follows a feature-based architecture, organizing application functionality into dedicated feature modules while keeping shared infrastructure and reusable components separate.

## Directory Structure

```text
src/
├── api/
├── app/
├── assets/
├── components/
│   ├── layout/
│   └── ui/
├── config/
├── features/
│   ├── demo/
│   ├── optimization/
│   └── planning/
├── lib/
├── test/
├── utils/
├── index.css
└── main.tsx
```

| Directory | Responsibility |
|---|---|
| `api/` | Shared HTTP client and error handling |
| `app/` | Application composition and providers |
| `assets/` | Static assets |
| `components/` | Shared layout and UI components |
| `config/` | Environment configuration and constants |
| `features/` | Feature-specific components, logic, and API operations |
| `lib/` | Shared library utilities |
| `test/` | Test environment configuration |
| `utils/` | Shared date, duration, and formatting utilities |

## Feature Modules

| Feature | Responsibility |
|---|---|
| `planning` | Weekly calendar, staffing metrics, employee workloads, and planning page orchestration |
| `optimization` | Optimization requests, assignment previews, result summaries, and proposal application |
| `demo` | Demonstration data reset and confirmation dialog |

Feature modules organize their internal functionality into API functions, components, hooks, types, and utilities where needed.

## Application Architecture

```mermaid
flowchart TD
    App[App and Providers] --> Page[PlanningPage]
    Page --> Components[Feature Components]
    Page --> Hook[usePlanningPage]
    Hook --> Queries[Query and Mutation Hooks]
    Queries --> FeatureAPI[Feature API Functions]
    FeatureAPI --> Client[Shared Axios Client]
    Client --> Backend[FastAPI Backend]
```

## Separation of Responsibilities

`PlanningPage.tsx` focuses on rendering and component composition, while `usePlanningPage.ts` coordinates planning operations and application state.

Dedicated query and mutation hooks manage server communication. Shared utilities handle reusable calculations, formatting, and error classification.

UI components receive data and callbacks through props rather than implementing scheduling business logic.

## Design Decisions

| Decision | Rationale |
|---|---|
| Feature-based organization | Keeps related functionality together |
| Custom hooks | Separates application logic from rendering |
| Reusable UI components | Reduces duplication and improves visual consistency |
| Shared HTTP client | Centralizes API communication |
| TypeScript interfaces | Defines explicit data contracts |
| Co-located tests | Keeps tests close to the functionality they verify |

## Related Documentation

- [State Management](state-management.md)
- [API Integration](api-integration.md)
- [Testing](testing.md)