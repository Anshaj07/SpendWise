
# SpendWise — Personal Finance Management System

SpendWise is a full-stack personal finance management application that helps users track income, manage expenses, set monthly budgets, and analyse their financial activities through an interactive dashboard.

The application uses a RESTful backend architecture with JWT authentication, a responsive React frontend, PostgreSQL for persistent data storage, and Docker for containerised execution.

## Technology Stack

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-5.2-092E20?logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?logo=jsonwebtokens)
![Tests](https://img.shields.io/badge/Backend%20Tests-26-success)

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, Django, Django REST Framework |
| Database | PostgreSQL |
| Authentication | JWT, Simple JWT |
| Data Visualization | Recharts |
| API Communication | Axios |
| Routing | React Router |
| Containerization | Docker, Docker Compose |
| Testing | Django APITestCase, Postman |
| Version Control | Git, GitHub |

## Key Features

### Authentication and User Management

- User registration and login
- JWT-based access and refresh tokens
- Protected frontend routes
- User profile management
- User-specific data isolation

### Transaction Management

- Create, view, update, and delete transactions
- Track income and expenses separately
- Organize transactions using categories
- Search and filter financial records
- View transaction history

### Category Management

- Create custom income and expense categories
- Update and delete categories
- Prevent deletion of categories associated with existing financial records

### Budget Management

- Set monthly budgets for expense categories
- Automatically calculate budget utilization
- Track remaining budget amounts
- Display budget progress and overspending indicators

### Financial Dashboard

- Total income
- Total expenses
- Net balance
- Savings rate
- Monthly financial trends
- Category-wise expense distribution
- Budget utilization
- Recent transactions

## System Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B -->|HTTP Requests and JWT| C[Django REST API]
    C --> D[Authentication and Permissions]
    D --> E[Business Logic and Serializers]
    E --> F[Django ORM]
    F --> G[(PostgreSQL Database)]
    G --> F
    F --> E
    E --> C
    C -->|JSON Response| B
    B --> H[Interactive Financial Dashboard]
```

The frontend communicates with the backend through REST APIs. Django handles authentication, request validation, business logic, and database operations.

PostgreSQL stores user accounts, categories, transactions, and budgets. Financial information is restricted to the authenticated user.

## Database Design

```mermaid
erDiagram
    USER ||--o{ CATEGORY : owns
    USER ||--o{ TRANSACTION : records
    USER ||--o{ BUDGET : creates
    CATEGORY ||--o{ TRANSACTION : classifies
    CATEGORY ||--o{ BUDGET : defines

    USER {
        int id PK
        string username
        string email
        string password
        string first_name
        string last_name
    }

    CATEGORY {
        int id PK
        int user_id FK
        string name
        string type
    }

    TRANSACTION {
        int id PK
        int user_id FK
        int category_id FK
        string title
        decimal amount
        string description
        date date
        datetime created_at
        datetime updated_at
    }

    BUDGET {
        int id PK
        int user_id FK
        int category_id FK
        decimal amount
        int month
        int year
        datetime created_at
    }
```

### Database Constraints

- Transaction and budget amounts must be positive.
- Categories are associated with individual users.
- Duplicate category names of the same type are restricted per user.
- Budgets are unique for each user, category, month, and year.
- Budgets can only be assigned to expense categories.
- Financial records are protected against unauthorized access.

## REST API Documentation

Base URL:

```
http://localhost:8000/api/
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Register a new user |
| POST | `/api/auth/login/` | Obtain JWT tokens |
| POST | `/api/auth/token/refresh/` | Refresh access token |
| GET | `/api/auth/profile/` | Retrieve user profile |
| PATCH | `/api/auth/profile/` | Update user profile |

### Categories

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/categories/` | List user categories |
| POST | `/api/categories/` | Create a category |
| GET | `/api/categories/{id}/` | Retrieve a category |
| PATCH | `/api/categories/{id}/` | Update a category |
| DELETE | `/api/categories/{id}/` | Delete a category |

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/transactions/` | List transactions |
| POST | `/api/transactions/` | Create a transaction |
| GET | `/api/transactions/{id}/` | Retrieve a transaction |
| PATCH | `/api/transactions/{id}/` | Update a transaction |
| DELETE | `/api/transactions/{id}/` | Delete a transaction |

### Budgets

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/budgets/` | List budgets |
| POST | `/api/budgets/` | Create a budget |
| GET | `/api/budgets/{id}/` | Retrieve a budget |
| PATCH | `/api/budgets/{id}/` | Update a budget |
| DELETE | `/api/budgets/{id}/` | Delete a budget |

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/` | Retrieve financial analytics |

Protected endpoints require an authorization header:

```
Authorization: Bearer <access_token>
```

### Example Transaction Request

```json
{
    "title": "Lunch",
    "category": 1,
    "amount": "250.00",
    "description": "Lunch expense",
    "date": "2026-12-22"
}
```

The category ID must belong to the authenticated user.

## Getting Started

### Prerequisites

- Git
- Docker Desktop or Docker Engine
- Docker Compose

### Installation Using Docker

Clone the repository:

```bash
git clone https://github.com/Anshaj07/SpendWise.git
cd SpendWise
```

Create an environment configuration file:

```bash
cp .env.example .env
```

Update `.env` with a unique Django secret key and database password.

```env
DJANGO_SECRET_KEY=your-unique-secret-key
DJANGO_DEBUG=True

DB_NAME=spendwise_db
DB_USER=spendwise_user
DB_PASSWORD=your-database-password
DB_HOST=localhost
DB_PORT=5432
```

Build and start the application:

```bash
docker compose up --build -d
```

Verify the containers:

```bash
docker compose ps
```

### Application URLs

| Service | URL |
|---|---|
| React Frontend | http://localhost:5173 |
| Django REST API | http://localhost:8000/api/ |
| Django Admin | http://localhost:8000/admin/ |

Register a new account through the frontend to start using the application.

To create a Django administrator:

```bash
docker compose exec backend python manage.py createsuperuser
```

## Docker Architecture

```mermaid
flowchart TD
    A[Browser] -->|Port 5173| B[React Container]
    B -->|API via published port 8000| C[Django Container]
    C -->|Internal Port 5432| D[PostgreSQL Container]
    D --> E[(Persistent Docker Volume)]
```

The application consists of three services:

- Frontend container running React and Vite.
- Backend container running Django REST Framework.
- Database container running PostgreSQL.

Docker volumes preserve database records when containers are stopped and recreated.

### Useful Docker Commands

```bash
# Start application
docker compose up -d

# Stop application
docker compose down

# Check container status
docker compose ps

# View backend logs
docker compose logs backend

# Rebuild application
docker compose up --build -d
```

Avoid running `docker compose down -v` unless you intentionally want to remove the database volume and its stored data.

## Manual Installation

For development without Docker, install Python 3.12, Node.js 24, and PostgreSQL 17.

### Backend Setup

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create a PostgreSQL database and user, then configure the database credentials and Django secret key in `.env`.

```bash
cd backend
python manage.py migrate
python manage.py runserver
```

### Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

## Automated Testing

The backend includes 26 automated API tests covering authentication, financial operations, data isolation, validation, and financial calculations.

| Test Category | Number of Tests |
|---|---:|
| Authentication and Profile | 8 |
| Category Management | 4 |
| Transactions and Data Security | 8 |
| Budget Management | 4 |
| Dashboard Calculations | 2 |
| Total | 26 |

Run tests locally:

```bash
cd backend
python manage.py test
```

Run tests inside Docker:

```bash
docker compose exec backend python manage.py test
```

All 26 tests passed during local backend testing.

Django uses a separate test database to prevent modifications to existing application data.

## Project Structure

```text
SpendWise/
├── backend/
│   ├── accounts/
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── tests.py
│   ├── config/
│   │   ├── settings.py
│   │   └── urls.py
│   ├── expenses/
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── analytics.py
│   │   ├── urls.py
│   │   └── tests.py
│   ├── Dockerfile
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   └── App.jsx
│   ├── Dockerfile
│   ├── .dockerignore
│   └── package.json
├── .dockerignore
├── .env.example
├── .gitignore
├── docker-compose.yml
├── requirements.txt
└── README.md
```

## Security

- JWT-based authentication
- Django password hashing
- Protected API endpoints
- User-specific querysets
- Server-side input validation
- Environment-based secret management
- Database integrity constraints
- Restricted cross-origin requests

The current Docker configuration is intended for local development. Production deployment requires additional security configuration, HTTPS, production-grade servers, and secure credential management.

## Future Improvements

- Cloud deployment
- Production-ready server configuration
- Continuous integration and deployment
- Export financial reports in CSV and PDF formats
- Recurring transaction management
- Budget notification system
- Advanced financial insights

## Project Status

Core application development, PostgreSQL integration, automated backend testing, and Docker containerization are implemented.

Cloud deployment is planned as the next infrastructure milestone.

## Developer

**Anshaj**

B.Tech Student — Thapar Institute of Engineering and Technology

GitHub: [Anshaj07](https://github.com/Anshaj07)

---

SpendWise was developed as a practical full-stack software engineering project covering frontend development, backend development, relational databases, REST APIs, authentication, automated testing, and containerization.
