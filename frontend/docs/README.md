# Smart Planner – Frontend

## Overview

The Smart Planner frontend provides an interactive weekly planning interface for managing cleaning shift coverage, reviewing employee workloads, and applying optimized employee assignments.

The application is designed as a focused, single-page planning tool rather than a complete workforce management system.

## Responsibilities

- Displaying weekly shifts and staffing coverage.
- Visualizing employee workloads.
- Navigating between planning weeks.
- Running optimization through the backend API.
- Previewing proposed assignments and projected staffing metrics.
- Applying or discarding optimization proposals.
- Handling loading, empty, and error states.
- Restoring demonstration data.

## Core Technologies

| Technology | Purpose |
|---|---|
| React | Component-based user interface |
| TypeScript | Static typing |
| Vite | Development server and build tooling |
| Tailwind CSS | Styling and responsive layouts |
| shadcn/ui | Reusable UI components |
| TanStack Query | Server state management |
| Axios | HTTP communication |
| date-fns | Date manipulation |
| Lucide React | Interface icons |
| Vitest | Automated testing |
| React Testing Library | Component and interaction testing |

## Design Principles

The frontend emphasizes reusable components, separation of concerns, predictable state management, and consistent error handling.

Business rule enforcement and optimization remain the responsibility of the backend. The frontend provides visualization, interaction, and user feedback.

## Documentation

| Document | Description |
|---|---|
| [Architecture](architecture.md) | Application structure and component responsibilities |
| [State Management](state-management.md) | Server state, local state, and operation lifecycle |
| [API Integration](api-integration.md) | HTTP communication and error handling |
| [Testing](testing.md) | Automated tests and continuous integration |
| [Configuration](configuration.md) | Environment variables and application settings |

## Getting Started

For installation and local development instructions, see the [project README](../../README.md).

## Live Demo

https://smart-planner-xyuq.onrender.com

The application uses fictional demonstration data and operates independently of real company systems.