# TaskFlow — Project & Task Management System

![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)
![Status](https://img.shields.io/badge/Status-In_Development-orange?style=for-the-badge)

## Overview

TaskFlow is a full-stack project and task management system designed to help organizations manage their projects, teams, tasks, and daily workflows through a centralized workspace.

The system provides role-based access control, company-level data isolation, project collaboration, task tracking, and dashboard analytics.

TaskFlow aims to simplify team collaboration, improve productivity, and provide better visibility into organizational performance.

## Project Status

🚧 **Currently under active development.**

The core backend modules have been implemented. Frontend development is ongoing, with authentication, dashboard, user management, and global notifications already implemented.

## Technology Stack

### Backend

- ASP.NET Core Web API
- C#
- Entity Framework Core
- SQL Server
- LINQ
- RESTful APIs
- JWT Authentication
- Dependency Injection
- Swagger / OpenAPI

### Frontend

- Angular
- TypeScript
- HTML5
- SCSS
- Angular Signals
- RxJS
- Angular Router
- Reactive application state
- HTTP Interceptors
- Route Guards

## Core Features

### Authentication & Authorization

- JWT-based authentication
- Secure password hashing
- Role-based authorization
- Protected API endpoints
- Angular authentication and role guards
- Centralized HTTP interceptors
- Session management
- Account activation and deactivation

### User Management

- Create and edit users
- Assign and update user roles
- Activate and deactivate user accounts
- Search and filter users
- Server-side pagination and sorting
- User statistics
- Protection against removing the last active administrator

### Project Management

- Create, update, and delete projects
- Project lifecycle management
- Project start and due dates
- Project status tracking
- Project search and filtering
- Project member management
- Project-level permissions

### Task Management

- Create, update, and delete tasks
- Assign tasks to project members
- Task priority management
- Task status workflow
- Due date tracking
- Overdue task identification
- Task comments
- File attachments
- Task search, filtering, sorting, and pagination

### Dashboard & Analytics

- Project statistics
- Task statistics
- User statistics
- Task completion rates
- Project status overview
- Task priority distribution
- Recent tasks
- Personal productivity statistics
- Role-based dashboard data

### User Interface

- Modern login page
- Responsive application layout
- Collapsible sidebar
- Reusable components
- Confirmation dialogs
- Global toast notifications
- Loading and error states
- Dynamic data tables
- Search and filtering controls

## User Roles

| Role | Description |
|---|---|
| Admin | Manages company users, projects, permissions, and workspace operations. |
| Manager | Manages authorized projects, project members, and tasks. |
| Employee | Accesses permitted projects, manages assigned tasks, and collaborates with team members. |

## Project Lifecycle

Projects support the following statuses:

- Planned
- Active
- On Hold
- Completed
- Cancelled

## Task Workflow

```text
Todo → In Progress → In Review → Completed
```

Task priorities:

- Low
- Medium
- High
- Urgent

## System Architecture

TaskFlow follows a layered architecture that separates business logic, data access, API endpoints, and frontend presentation.

### Backend Structure

```text
TaskFlow.Api/
├── Configurations/
├── Controllers/
├── Data/
├── DTOs/
├── Enums/
├── Helpers/
├── Interfaces/
├── Middelwares/
├── Migrations/
├── Models/
├── Services/
├── Program.cs
└── TaskFlow.Api.csproj
```

### Frontend Structure

```text
Frontend/TaskFlow/
├── public/
├── src/
│   ├── app/
│   │   ├── auth-guard/
│   │   ├── components/
│   │   ├── enums/
│   │   ├── interceptors/
│   │   ├── interfaces/
│   │   ├── services/
│   │   ├── app.component.ts
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── environments/
│   ├── index.html
│   ├── main.ts
│   └── styles.scss
├── angular.json
└── package.json
```

## Database Design

The database consists of the following main entities:

| Entity | Purpose |
|---|---|
| Company | Organization and workspace information |
| User | User accounts and system roles |
| Project | Project information and lifecycle |
| ProjectMember | Project membership and project-level roles |
| WorkTask | Task information, assignments, and workflow |
| TaskComment | Task discussions and collaboration |
| TaskAttachment | Task-related file attachments |

Entity Framework Core is used for database access, relationships, entity configurations, and migrations.

## API Modules

| Module | Base Endpoint |
|---|---|
| Authentication | `/api/Auth` |
| Users | `/api/Users` |
| Projects | `/api/Projects` |
| Project Members | `/api/Projects/{projectId}/members` |
| Tasks | `/api/Tasks` |
| Task Comments | `/api/Tasks/{taskId}/comments` |
| Task Attachments | `/api/Tasks/{taskId}/attachments` |
| Dashboard | `/api/Dashboard` |

## Security

The application includes several security mechanisms:

- JWT authentication
- Password hashing
- Role-based access control
- Company-level data isolation
- Project membership validation
- Server-side request validation
- Controlled task status transitions
- File upload validation
- Private file storage
- Global exception handling
- Transaction-based protection for critical operations

Sensitive configuration files, credentials, JWT signing keys, and uploaded files are excluded from source control.

Additional security reviews and automated tests are planned before production deployment.

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- .NET SDK compatible with the backend project
- SQL Server
- Entity Framework Core CLI
- Node.js
- npm
- Angular CLI
- Git

### Backend Setup

Navigate to the backend directory:

```bash
cd TaskFlow.Api
```

Restore dependencies:

```bash
dotnet restore
```

Configure the SQL Server connection string, JWT settings, and initial administrator credentials using local configuration, .NET User Secrets, or environment variables.

Local configuration files are not included in the repository for security reasons.

Apply database migrations:

```bash
dotnet ef database update
```

Run the backend:

```bash
dotnet run
```

Default development API URL:

```text
https://localhost:7033/api
```

### Frontend Setup

From the repository root, navigate to the Angular project:

```bash
cd Frontend/TaskFlow
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
ng serve
```

Open the application in your browser:

```text
http://localhost:4200
```

Make sure the backend is running and the Angular environment configuration points to the correct API URL.

## Development Roadmap

### Backend

- [x] Database design and entity configurations
- [x] Authentication and authorization
- [x] Company-level data isolation
- [x] User management
- [x] Project management
- [x] Project members management
- [x] Task management
- [x] Task status workflow
- [x] Task comments
- [x] Task attachments
- [x] Dashboard APIs
- [x] Search, filtering, sorting, and pagination
- [x] Global exception handling
- [ ] Password management
- [ ] Automated API testing
- [ ] Final security review

### Frontend

- [x] Angular project architecture
- [x] Interfaces and enums
- [x] Authentication services
- [x] Route guards and HTTP interceptors
- [x] Login page
- [x] Main application layout
- [x] Dashboard
- [x] Users management
- [x] Create and edit users
- [x] Change user roles
- [x] Activate and deactivate accounts
- [x] Global toast notifications
- [ ] Projects management
- [ ] Project details
- [ ] Project members management
- [ ] Tasks management
- [ ] Task details
- [ ] Task comments
- [ ] Task attachments
- [ ] My Tasks page
- [ ] User profile
- [ ] Final UI and responsive improvements
- [ ] Automated frontend testing

### Deployment

- [ ] Production environment configuration
- [ ] Database deployment
- [ ] Backend deployment
- [ ] Frontend deployment
- [ ] CI/CD pipeline

## Future Enhancements

- Kanban board with drag-and-drop functionality
- Real-time notifications using SignalR
- Activity logs
- Advanced reporting and analytics
- Excel and PDF exports
- Email notifications
- Dark mode
- Docker support

## Development Goals

This project focuses on applying professional software development practices, including:

- Separation of concerns
- SOLID principles
- Reusable components
- Clean and maintainable code
- RESTful API design
- Secure authentication and authorization
- Scalable application architecture
- Consistent user experience

## Author

**Yazan Amjad Abu Baker**

Full-Stack Software Development Project

---

**TaskFlow — Your work. Your team. One workspace.**