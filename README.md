> [!IMPORTANT]
> **This repository was created for LiKHA-IT's technical test and does not guarantee functionality.**

# Technical Assessment

## Overview

Welcome to the technical assessment phase of our recruitment process. This take-home examination is designed to evaluate your coding standards, problem-solving skills, and ability to navigate an existing codebase.

## 1. Timeline and Communication

- **Duration**: You have 3 calendar days to complete this assessment, starting from the time the invitation email was received.
- **Support**: We do not provide technical support.

## 2. Environment Setup

- **Forking**: Please fork this repository to your personal GitHub account.
- **Visibility**: Ensure your forked repository is set to **Public** so our engineering team can review your code submission.

## 3. Scope of Work

Upon setting up the repository, locate the `TICKETS.md` file in the root directory. This file contains the detailed specifications for the required tasks:

- 1 Feature Implementation
- 1 Bug Fix

## 4. Development Workflow

We expect you to follow best practices regarding version control and documentation:

- **Branching**: Create a dedicated branch for each specific task. Do not commit all changes to the main branch directly. (NOTE: please double check your work and make sure all tests pass)
- **Pull Requests**: Open a separate Pull Request (PR) for each task.
- **Documentation**: We place high value on communication. Ensure your PR descriptions are thorough, explaining your logic, architectural decisions, and how you solved the specific problem.

## 5. Evaluation Criteria

We will review your submission based on the following:

- **Solution Quality**: Functionality and robustness of the code.
- **Code Quality**: Cleanliness, readability, and adherence to standard patterns.
- **Documentation**: The clarity and detail of your Pull Request descriptions.
- **Going Above and Beyond**: You are encouraged to review the entire codebase. If you identify architectural flaws, security risks, or areas for optimization, feel free to open additional PRs or include a critique in your notes. This initiative is highly valued.

## 6. Submission Instructions

Once you have completed the assessment, please reply to the invitation email with the direct links to your Pull Requests using the format below:

Email subject

```
LiKHA-IT TECHNICAL TEST: [Your name]
```

Email contents

```
TASK 1: [Link to Feature PR]
TASK 2: [Link to Bug Fix PR]
BONUS/CRITIQUE: [Link to Optional/Refactoring PR]
** add any other PRs as needed **
```

NOTE: Please don't embed the PR url with the PR title. The following will suffice: `PR Title: https://github.com/{your-github-id}/likhait-technical-test/pull/{pull-request-number}`

Good luck, and we look forward to reviewing your code.

---

# System Description

A full-stack expense tracking application with calendar-based visualization for managing personal finances.

## Table of Contents

- [System Overview](#system-overview)
- [Assessment Requirements Implemented](#assessment-requirements-implemented)
- [Core Concepts](#core-concepts)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Linux Runner Commands](#linux-runner-commands)
- [Running Tests](#running-tests)
- [Database Operations](#database-operations)
- [Environment Configuration](#environment-configuration)
- [API Endpoints](#api-endpoints)
- [Contributing](#contributing)

## System Overview

The Expense System is a modern web application designed to help users track and visualize their expenses through an intuitive calendar interface. Built with a React frontend and Rails API backend, it provides a seamless experience for recording daily expenses, categorizing spending, and understanding financial patterns.

## Assessment Requirements Implemented

- **BUG-001 - Expense ordering:** history results are ordered by expense date from newest to oldest, with deterministic creation-time and ID tie breakers. Month filtering also uses the expense date.
- **FEATURE-001 - Category management:** users can create a category from the expense form. The backend validates and persists it, and the new category is inserted and selected immediately in the UI.
- **BONUS-001 - Future-date prevention:** new expenses default to today, the date picker blocks later dates, and both frontend and backend validations reject future dates.

Implementation details, architectural decisions, test coverage, and manual verification steps are recorded in [`IMPLEMENTATION.md`](IMPLEMENTATION.md). If you are new to TypeScript, React, Ruby, or Rails, read the annotated, file-by-file [`CODE_WALKTHROUGH.md`](CODE_WALKTHROUGH.md).

## Core Concepts

### Calendar-Based Visualization

Expenses are displayed in a monthly calendar grid, making it easy to see spending patterns across days and weeks.

### Category Organization

The application starts with 10 default categories and allows users to create additional categories from the expense form.

### Real-Time Updates

Creating, updating, or deleting an expense refreshes the current view immediately without a page reload. Other same-origin tabs are also notified immediately. Every open History view polls uncached server data every three seconds, so separate browser sessions update automatically as well. Categories use the same synchronization behavior.

### RESTful Architecture

Clean separation between frontend and backend enables scalability and maintainability.

## Technology Stack

### Frontend

- **React 18.2** with **TypeScript 5.3** for type-safe UI development
- **Vite 5.1** as the modern build tool and development server
- Custom **"Vibes"** component library for consistent design

### Backend

- **Ruby 3.3.7** with **Rails 7.2** in API-only mode
- **MySQL 8.0** for relational data storage
- **RSpec** for comprehensive testing

### Infrastructure

- **Docker Compose** for containerized development and deployment
- **Puma** web server for handling concurrent requests
- **CORS** configured for frontend-backend communication

## Prerequisites

The recommended setup requires:

- A Linux machine, WSL 2, or another environment capable of running Bash
- Docker Engine with the Docker Compose v2 plugin
- Ports `5173`, `3000`, and `3306` available

For a manual installation without Docker, install Ruby `3.3.7`, Bundler `2.6.9`, MySQL `8.0`, and Node.js `18` or newer.

## Quick Start

### Linux Runner (Recommended)

```bash
cd likhait-technical-test
chmod +x run-linux.sh
./run-linux.sh --detach
```

Docker builds the images, waits for MySQL, applies Rails migrations, loads the idempotent default categories, and starts the backend and frontend. Open:

- Frontend: <http://localhost:5173>
- Backend API: <http://localhost:3000/api>

Follow startup and application logs with:

```bash
./run-linux.sh logs
```

Press `Ctrl+C` to stop following logs; the detached services continue running. To start directly with Docker Compose instead, run:

```bash
docker compose up --build
```

### Manual Setup

#### Backend

```bash
cd backend
bundle install

# Configure these values for your local MySQL installation.
export DATABASE_HOST=localhost
export DATABASE_USERNAME=expense_user
export DATABASE_PASSWORD=expense_password

bundle exec rails db:create db:migrate db:seed
bundle exec rails server
```

#### Frontend

```bash
cd frontend
npm ci
VITE_API_URL=http://localhost:3000 npm run dev -- --host
```

## Linux Runner Commands

Run `./run-linux.sh help` for the complete command list. The common commands are:

```bash
./run-linux.sh             # Build and run in the foreground
./run-linux.sh --detach    # Build and run in the background
./run-linux.sh logs        # Follow logs from all services
./run-linux.sh migrate     # Apply Rails migrations
./run-linux.sh check       # Run tests, lint, and the frontend build
./run-linux.sh stop        # Stop services without deleting data
```

`./run-linux.sh reset` is destructive: after confirmation it deletes the project's MySQL and dependency volumes, then rebuilds the stack. Use it only when existing local data is no longer needed.

If Docker reports a permissions error on Linux, either add your user to the `docker` group and sign in again, or run the Docker commands with the privileges appropriate for your installation.

## Running Tests

Run the complete pre-submission check from the repository root:

```bash
./run-linux.sh check
```

This prepares an isolated MySQL test database, runs the backend RSpec suite, checks Ruby style with RuboCop, and compiles a production frontend bundle. Individual checks are also available:

```bash
./run-linux.sh test
./run-linux.sh lint
./run-linux.sh build
```

The frontend currently has no separate automated test or lint script; TypeScript checking is included in `npm run build`.

### Direct Container Commands

With the stack already running:

```bash
docker compose exec -T -e MYSQL_PWD=rootpassword db mysql --user=root --execute \
  "CREATE DATABASE IF NOT EXISTS expense_system_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; GRANT ALL PRIVILEGES ON expense_system_test.* TO 'expense_user'@'%'; FLUSH PRIVILEGES;"
docker compose exec -T -e RAILS_ENV=test backend bundle exec rails db:test:prepare
docker compose exec -T -e RAILS_ENV=test backend bundle exec rspec
docker compose exec -T backend bundle exec rubocop
docker compose exec -T frontend npm run build
```

## Database Operations

### Using Docker

```bash
./run-linux.sh migrate
docker compose exec backend bundle exec rails db:seed
docker compose exec backend bundle exec rails console
```

To reset only the Rails development database, run `docker compose exec backend bundle exec rails db:reset`. This deletes and recreates the development data.

### Without Docker

```bash
cd backend
bundle exec rails db:migrate
bundle exec rails db:reset
bundle exec rails console
```

## Environment Configuration

Docker Compose provides development defaults. Override these variables when using another database or deployment environment.

### Backend

```bash
DATABASE_HOST=your-db-host
DATABASE_PORT=3306
DATABASE_NAME=expense_system_development
DATABASE_USERNAME=your-db-user
DATABASE_PASSWORD=your-password
RAILS_ENV=production
SECRET_KEY_BASE=your-generated-secret
```

### Frontend

```bash
VITE_API_URL=http://localhost:3000
```

`VITE_API_URL` is the backend origin without a trailing `/api`; the frontend appends the API paths.

## API Endpoints

The main JSON endpoints are:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/categories` | List categories |
| `POST` | `/api/categories` | Create a category |
| `GET` | `/api/expenses` | List expenses, optionally filtered by `year` and `month` |
| `POST` | `/api/expenses` | Create an expense |
| `PUT` / `PATCH` | `/api/expenses/:id` | Update an expense |
| `DELETE` | `/api/expenses/:id` | Delete an expense |

## Contributing

1. Create a dedicated branch for each assessment task.
2. Keep the feature, bug fix, and optional bonus or infrastructure work in separate pull requests.
3. Explain the behavior, decisions, test coverage, and manual verification in each PR description.
4. Add or update tests for behavior changes and preserve TypeScript type safety.
5. Run `./run-linux.sh check` before opening each PR.

The recommended submission split is:

- `FEATURE-001`: dynamic category management
- `BUG-001`: expense-date ordering and month filtering
- `BONUS-001`: future-date prevention
- `BONUS/CRITIQUE`: Linux and Docker portability improvements

The implementation is prepared for this split, but branches and pull requests must be created in the submitter's public fork so the final URLs belong to the correct GitHub account.

---

**Built with Ruby on Rails + React + TypeScript**
