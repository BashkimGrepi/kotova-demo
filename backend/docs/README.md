# Smart Planner – Backend

## Overview

The Smart Planner backend provides the REST API, scheduling business logic, database operations, and constraint-based optimization engine for the Smart Planner application.

It is built with Python and FastAPI, using PostgreSQL for persistent storage and Google OR-Tools CP-SAT for shift optimization.

The backend is responsible for ensuring that employee assignments satisfy mandatory scheduling constraints before being persisted.

## Responsibilities

- Providing weekly planning data and staffing metrics.
- Managing employees, customers, shifts, assignments, and employee unavailability.
- Validating employee assignments against business rules.
- Generating optimized assignment proposals.
- Identifying and explaining unfilled shifts.
- Validating optimization proposals before persistence.
- Handling application errors and exceptions.
- Restoring fictional demo data.

## Core Technologies

| Technology | Purpose |
|---|---|
| Python 3.11 | Backend programming language |
| FastAPI | REST API framework |
| Pydantic | Data validation and configuration |
| SQLAlchemy | Database access and ORM |
| PostgreSQL | Relational database |
| Alembic | Database migrations |
| OR-Tools CP-SAT | Constraint-based optimization |
| Pytest | Automated testing |

## Design Principles

The backend emphasizes separation of concerns, explicit business rules, data integrity, maintainability, and predictable error handling.

Optimization and persistence are separated so that users can review proposed assignments before applying changes to the database.

## Documentation

| Document | Description |
|---|---|
| [Architecture](architecture.md) | Backend structure, layers, and responsibilities |
| [Database](database.md) | Data models, relationships, and database constraints |
| [Business Rules](business-rules.md) | Assignment validation and scheduling constraints |
| [Optimization](optimization.md) | CP-SAT model, objectives, constraints, and solver results |
| [API](api.md) | Core endpoints and request-response behavior |
| [Error Handling](error-handling.md) | Application exceptions and error responses |
| [Testing](testing.md) | Testing strategy and continuous integration |
| [Configuration](configuration.md) | Environment variables, constants, and application settings |

## Getting Started

For installation, database setup, environment configuration, and local development instructions, see the [project README](../../README.md).

## API Documentation

Interactive API documentation is available through FastAPI Swagger UI.

- Local: http://localhost:8000/docs
- Published demo: https://smart-planner-api-20ds.onrender.com/docs

## Scope

The backend is designed as a focused demonstration of automated shift planning rather than a complete workforce management system.

All example data is fictional, and the published demo operates independently of real company systems.