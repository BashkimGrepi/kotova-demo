# Smart Planner

Smart Planner is a web-based shift planning assistant designed to simplify workforce scheduling for companies.

The application automatically recommends suitable employees for unfilled shifts while respecting employee availability, required skills, overlapping assignments, and weekly working hour limits.

## Live Demo

**Application:** [https://smart-planner-xyuq.onrender.com](https://smart-planner-xyuq.onrender.com)

**API Documentation:** [https://smart-planner-api-20ds.onrender.com/docs](https://smart-planner-api-20ds.onrender.com/docs)

The demo contains fictional employees, customers, shifts, and availability data. No real personal information or external company systems are used.

## The Problem

Cleaning companies must coordinate multiple customer locations, employee schedules, skill requirements, and working hour restrictions.

Manually assigning employees to open shifts can be time-consuming, especially when several shifts overlap or require specialized cleaning skills.

Common scheduling challenges include:

- Finding employees with the required skills.
- Managing employee availability.
- Preventing overlapping assignments.
- Respecting weekly working hour limits.
- Distributing workload between employees.
- Identifying shifts that cannot be fully staffed.

## The Solution

Smart Planner uses constraint-based optimization to recommend employee assignments for open cleaning shifts.

The optimization engine is built with Google OR-Tools CP-SAT. It searches for feasible assignments while respecting mandatory business constraints and aims to maximize shift coverage and balance employee workloads.

The application assists supervisors in making scheduling decisions rather than replacing their decision-making.

Optimization results are presented as a preview before any changes are saved to the database.

## Key Features

- Weekly planning board.
- Shift coverage and staffing metrics.
- Employee workload visualization.
- Automatic shift filling using constraint-based optimization.
- Optimization preview with before-and-after comparisons.
- Explanation of unfilled shifts.
- Approval or rejection of proposed assignments.
- Demo data reset.
- API error handling and validation.

## Main Workflow

1. Open the weekly planning board.
2. Review existing assignments, open shifts, and employee workloads.
3. Run the optimization engine.
4. Review the proposed assignments and updated planning metrics.
5. Apply or discard the optimization results.
6. Review the updated weekly schedule.

Existing assignments are preserved during optimization. Proposed assignments are validated again by the backend before being persisted.

## Exception Handling

A realistic scheduling exception occurs when there are not enough qualified and available employees to fill all required shifts.

Instead of violating scheduling constraints, Smart Planner generates a feasible partial solution when one is available and leaves the remaining positions unfilled.

The application provides information about unfilled shifts and employee rejection reasons, helping supervisors identify staffing limitations and determine the necessary next steps.

Technical exceptions, including invalid assignments, conflicting schedules, failed API requests, and outdated optimization proposals, are also handled.

## Demo Scenarios

The application includes three weeks of fictional scheduling data.

| Week | Date                            | Scenario                        |
| ---- | ------------------------------- | ------------------------------- |
| 49   | November 30 – December 6, 2026  | Standard scheduling scenario    |
| 50   | December 7 – December 13, 2026  | Alternative scheduling scenario |
| 51   | December 14 – December 20, 2026 | Challenging staffing scenario   |

### Recommended Demo Workflow

1. Open week 49.
2. Run optimization and review the proposed assignments.
3. Apply the optimization results.
4. Navigate to week 51.
5. Run optimization and examine the remaining unfilled shifts.
6. Use Reset Demo to restore the original example data.



## Technical Documentation

- [Backend Documentation](backend/docs/README.md)
- [Frontend Documentation](frontend/docs/README.md)


## Technology Stack

### Backend

- Python 3.11
- FastAPI
- SQLAlchemy 2
- Pydantic
- Alembic
- PostgreSQL
- Psycopg
- Google OR-Tools CP-SAT
- Pytest

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- TanStack Query
- Axios
- Vitest
- React Testing Library

### Infrastructure

- Docker
- GitHub Actions
- Render

## Architecture

The application follows a client-server architecture with a separate frontend, REST API, and relational database.

The frontend handles user interaction, planning visualization, optimization previews, and API communication.

The backend is responsible for business rules, assignment validation, optimization, and database operations.

PostgreSQL stores employees, customers, shifts, assignments, and employee unavailability.

```text
React + TypeScript
        |
        | REST API
        v
FastAPI Backend
        |
        +-- Business Logic
        +-- Assignment Validation
        +-- CP-SAT Optimization
        |
        v
SQLAlchemy + PostgreSQL
```

## Project Structure

```text
kotova-project/
├── .github/
│   └── workflows/
├── backend/
│   ├── alembic/
│   ├── app/
│   ├── tests/
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
├── docker-compose.yml
└── README.md
```

## Getting Started

Follow the instructions below to run Smart Planner locally.

### Prerequisites

Make sure the following tools are installed:

- Git
- Python 3.11
- Node.js 24
- npm
- Docker and Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/BashkimGrepi/kotova-demo.git
cd kotova-project
```

### 2. Configure Environment Variables

Create local `.env` files using the provided `.env.example` files.

Configure the root environment file according to the Docker Compose database configuration.

The backend database connection must match the PostgreSQL credentials and exposed port defined in Docker Compose.

Backend environment variables:

```dotenv
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@localhost:5433/DATABASE
DEMO_MODE=true
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
```

Replace `USER`, `PASSWORD`, and `DATABASE` with the values configured for the local PostgreSQL container.

Frontend environment variables:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

Environment files containing credentials should not be committed to version control.

### 3. Start PostgreSQL

From the project root:

```bash
docker compose up -d
```

Verify that the database container is running:

```bash
docker compose ps
```

### 4. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment.

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS or Linux:

```bash
source .venv/bin/activate
```

Install the required dependencies:

```bash
python -m pip install -r requirements.txt
```

### 5. Run Database Migrations

Create the database schema:

```bash
alembic upgrade head
```

### 6. Populate the Database

Populate the database with fictional demo data:

```bash
python -m app.seed.seed
```

To restore the original demo dataset in an existing local demo database:

```bash
python -m app.seed.seed --reset
```

Warning: The reset operation modifies existing demo data. Only use it with a dedicated demo database.

### 7. Start the Backend

```bash
uvicorn app.main:app --reload
```

The backend is available at:

- API: [http://localhost:8000](http://localhost:8000)
- Swagger UI: [http://localhost:8000/docs](http://localhost:8000/docs)
- Health check: [http://localhost:8000/health](http://localhost:8000/health)
- Database health check: [http://localhost:8000/health/db](http://localhost:8000/health/db)

### 8. Set Up the Frontend

Open a new terminal from the project root:

```bash
cd frontend
npm ci
```

Ensure that the frontend `.env` file contains:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

Open the application:

[http://localhost:5173](http://localhost:5173)

## Testing

The project includes automated tests for backend business logic, optimization constraints, frontend utilities, and user interface behavior.

### Backend Tests

From the backend directory with the virtual environment activated:

```bash
python -m pytest -v
```

### Frontend Tests

From the frontend directory:

```bash
npm test
```

### Frontend Linting

```bash
npm run lint
```

### Frontend Production Build

```bash
npm run build
```

### Manual Testing

The main scenarios to verify include:

- Weekly planning board loading.
- Week navigation.
- Optimization preview.
- Applying and discarding proposed assignments.
- Employee workload calculations.
- Insufficient staffing scenarios.
- Demo data reset.
- API error handling.

## Continuous Integration

GitHub Actions provides separate CI workflows for the backend and frontend.

The backend workflow includes dependency installation, database migrations, and automated tests.

The frontend workflow includes dependency installation, linting, automated tests, and a production build.

## Deployment

The application is deployed on Render using three separate services:

- Static Site for the React frontend.
- Web Service for the FastAPI backend.
- Managed PostgreSQL database.

The deployed database is isolated from the local development database and contains only fictional demo data.

## Scope and Limitations

Smart Planner is a focused proof of concept rather than a complete workforce management system.

The current scope focuses on automated shift filling, optimization previews, and scheduling exception handling.

The following features are outside the current scope:

- Full authentication and authorization.
- Employee self-service.
- Payroll and invoicing.
- External company system integrations.
- Full manual shift management.
- Automated absence replacement workflows.

The published demo uses a shared database. Changes made by one visitor may affect other visitors. The Reset Demo feature restores the original example dataset.



The backend is hosted on a free Render instance, the first request after a period of inactivity may take longer due to server startup.

## Design Principles

The implementation emphasizes:

- Separation of concerns.
- Maintainability and readability.
- Explicit business rules.
- Data integrity.
- Error handling.
- Automated testing.
- Pragmatic software development.

The goal is to demonstrate a practical solution to a real scheduling problem while keeping the implementation focused and maintainable.
