
# TaskFlow — Project & Task Management System

![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)
![Status](https://img.shields.io/badge/Status-In_Development-orange?style=for-the-badge)

## Overview

TaskFlow is a full-stack, multi-tenant project and task management system designed to help organizations manage their projects, teams, tasks, and daily workflows through a centralized workspace.

The application combines secure authentication, company-level data isolation, role-based permissions, project collaboration, task management, and dashboard analytics within a modern and responsive user interface.

TaskFlow aims to simplify team collaboration, improve productivity, and provide better visibility into organizational performance.

## Project Status

**Currently under active development.**

The core backend modules have been implemented.

The frontend currently supports authentication, dashboard analytics, user management, project management, project membership, task management, task details, and task comments.

The remaining core frontend modules include task attachments, project-level task integration, and the My Tasks workspace.

Final system testing, automated testing, and production deployment are planned.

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
- Angular Standalone Components
- Angular Signals
- RxJS
- Angular Router
- Angular Forms
- HTTP Interceptors
- Route Guards
- Reactive application state

### Development Tools

- Visual Studio
- Visual Studio Code
- Git
- GitHub
- SQL Server Management Studio
- Swagger UI
- Angular CLI

## Core Features

### Authentication & Authorization

- JWT-based authentication
- Secure password hashing
- Role-based authorization
- Protected API endpoints
- Company-level data isolation
- Angular authentication and role guards
- Centralized HTTP interceptors
- Session management
- Token expiration handling
- Account activation and deactivation

### User Management

- Create and edit users
- Assign and update system roles
- Activate and deactivate user accounts
- Search and filter users
- Server-side pagination and sorting
- User statistics
- Protection against removing the last active administrator
- Confirmation dialogs and operation feedback

### Project Management

- Create, update, and delete projects
- Project lifecycle management
- Project start and due dates
- Project status tracking
- Project search and filtering
- Server-side pagination and sorting
- Project details workspace
- Project progress tracking
- Project-level permissions

### Project Members Management

- Add users to projects
- View project members
- Remove project members
- Manage project-level roles
- Display active and inactive members
- Project membership validation
- Protection of the last active project manager
- Project member statistics
- Permission-based management controls

### Project Statistics

- Total project members
- Active project members
- Total project tasks
- Completed tasks
- Overdue tasks
- Project completion percentage
- Project progress visualization
- Project timeline information

### Task Management

- Create, update, and delete tasks
- Assign tasks to project members
- Reassign tasks between eligible members
- Unassign tasks where permitted by workflow rules
- Task priority management
- Controlled task status transitions
- Task due date tracking
- Overdue task identification
- Task search and filtering
- Server-side pagination and sorting
- Assignment and deadline filters
- Task statistics
- Permission-based task actions
- Confirmation dialogs
- Success and error notifications

### Task Details

A dedicated task workspace provides detailed information about individual tasks.

- Task overview
- Task description
- Project information
- Task status and priority
- Assigned user information
- Due date and remaining days
- Task creation and update timestamps
- Completion information
- Task workflow visualization
- Permission-based management actions
- Task comments workspace
- Task attachments tab
- Loading, empty, and error states
- Responsive layout

### Task Comments

A collaborative discussion system allows authorized project members to communicate within individual tasks.

- View task comments
- Create comments
- Edit personal comments
- Delete personal comments
- Authorized management deletion
- Comment ownership validation
- Author information and role badges
- Comment timestamps
- Edited comment indicators
- Comment counter
- Maximum comment length of 2,000 characters
- Empty and whitespace-only comment validation
- Multiline comment support
- Safe text rendering through Angular interpolation
- Inline comment editing
- Inline deletion confirmation
- Comment refresh functionality
- Success and error notifications
- Responsive conversation interface

### Task Attachments

The backend attachment module currently supports:

- File uploads
- File downloads
- Attachment deletion
- Attachment metadata
- File size validation
- File type validation
- File signature validation
- Private file storage
- Permission-based file access
- Attachment cleanup during task deletion

Supported file formats:

- PDF
- PNG
- JPG
- JPEG

Maximum file size: 10 MiB per attachment.

**Frontend attachment integration is currently pending.**

### Dashboard & Analytics

- Project statistics
- Task statistics
- User statistics
- Task completion rates
- Project status overview
- Task priority distribution
- Recent tasks
- Personal task statistics
- Overdue task tracking
- Upcoming task deadlines
- Role-based dashboard data

### User Interface

- Modern authentication interface
- Responsive application layout
- Collapsible sidebar
- Reusable Angular components
- Global toast notifications
- Confirmation dialogs
- Dynamic data tables
- Search and filtering controls
- Status and priority badges
- User avatars and role indicators
- Loading indicators
- Empty states
- Error states
- Responsive forms
- Consistent global styling

## User Roles

TaskFlow separates system-level roles from project-level roles.

### System Roles

| Role | Description |
|---|---|
| Admin | Manages company users, projects, permissions, tasks, and workspace operations. |
| Manager | Accesses member projects and manages projects where assigned the ProjectManager role. |
| Employee | Accesses permitted projects, updates assigned tasks within workflow rules, and collaborates with team members. |

### Project Roles

| Role | Description |
|---|---|
| ProjectManager | Provides project-level management permissions when combined with the Manager system role. |
| Member | Provides access to project information and collaboration features without project management privileges. |

A Manager does not automatically receive management permissions for every project.

Permissions are determined by system role, project membership, project role, resource ownership, and applicable workflow rules.

## Task Permissions

| Permission | Admin | Project Manager | Regular Manager | Employee |
|---|:---:|:---:|:---:|:---:|
| View permitted tasks | Yes | Yes | Yes | Yes |
| Create tasks | Yes | Yes | No | No |
| Edit tasks | Yes* | Yes* | No | No |
| Assign or reassign tasks | Yes* | Yes* | No | No |
| Start or submit assigned tasks | Yes* | Yes* | Yes* | Yes* |
| Complete tasks | Yes* | Yes* | No | No |
| Return tasks for revision | Yes* | Yes* | No | No |
| Reopen completed tasks | Yes* | Yes* | No | No |
| Delete tasks | Yes | Yes | No | No |

*Subject to task status, assignment requirements, and workflow validation.

All operations are restricted by company-level data isolation. Non-admin users must have the required project membership.

## Comment Permissions

| Permission | Admin | Project Manager | Regular Manager | Employee |
|---|:---:|:---:|:---:|:---:|
| View comments | Yes | Yes | Yes | Yes |
| Create comments | Yes | Yes | Yes | Yes |
| Edit own comments | Yes | Yes | Yes | Yes |
| Delete own comments | Yes | Yes | Yes | Yes |
| Edit other users' comments | No | No | No | No |
| Delete other users' comments | Yes | Yes | No | No |

Comment access is restricted to active users within the same company and authorized project members.

Administrators and authorized project managers can moderate comments by deleting them, but cannot modify another user's comment.

## Project Lifecycle

Projects support the following statuses:

- Planned
- Active
- On Hold
- Completed
- Cancelled

## Task Workflow

The task workflow enforces controlled transitions between task statuses.

```mermaid
flowchart LR
    A[Todo] --> B[In Progress]
    B --> C[In Review]
    C --> D[Completed]
    C -->|Return for revision| B
    D -->|Reopen| B
```

### Workflow Rules

- Tasks begin in the Todo status.
- Starting a task requires a valid active assignment.
- Tasks in progress can be submitted for review.
- Tasks under review can be completed by authorized management.
- Authorized management can return tasks for revision.
- Authorized management can reopen completed tasks.
- Tasks under review or completed cannot be directly edited or reassigned.
- Invalid status transitions are rejected by the backend.
- Completion timestamps are managed automatically.

### Task Priorities

| Priority | Description |
|---|---|
| Low | Non-urgent tasks |
| Medium | Standard priority tasks |
| High | Important tasks |
| Urgent | Tasks requiring immediate attention |

## System Architecture

TaskFlow follows a layered architecture that separates business logic, data access, API endpoints, and frontend presentation.

```mermaid
flowchart TD
    A[Angular Components] --> B[Angular Services]
    B --> C[HTTP Interceptors]
    C --> D[ASP.NET Core Controllers]
    D --> E[Business Services]
    E --> F[Entity Framework Core]
    F --> G[(SQL Server)]
    E --> H[Private File Storage]
```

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
│   │   │   ├── tasks/
│   │   │   │   ├── assign-task/
│   │   │   │   ├── create-task/
│   │   │   │   ├── delete-task/
│   │   │   │   ├── edit-task/
│   │   │   │   ├── task-actions/
│   │   │   │   ├── task-comments/
│   │   │   │   ├── task-details/
│   │   │   │   └── update-task-status/
│   │   │   └── ...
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

Entity Framework Core is used for database access, relationships, entity configurations, transactions, and migrations.

### Entity Relationships

```mermaid
erDiagram
    COMPANY ||--o{ USER : contains
    COMPANY ||--o{ PROJECT : owns
    PROJECT ||--o{ PROJECT_MEMBER : includes
    USER ||--o{ PROJECT_MEMBER : joins
    PROJECT ||--o{ WORK_TASK : contains
    USER ||--o{ WORK_TASK : creates
    USER o|--o{ WORK_TASK : assigned_to
    WORK_TASK ||--o{ TASK_COMMENT : contains
    USER ||--o{ TASK_COMMENT : writes
    WORK_TASK ||--o{ TASK_ATTACHMENT : contains
    USER ||--o{ TASK_ATTACHMENT : uploads
```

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

### Task Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/Tasks` | Retrieve filtered and paginated tasks |
| GET | `/api/Tasks/{id}` | Retrieve task details |
| POST | `/api/Tasks` | Create a task |
| PUT | `/api/Tasks/{id}` | Update task information and assignment |
| PATCH | `/api/Tasks/{id}/status` | Update task status |
| DELETE | `/api/Tasks/{id}` | Delete a task |

### Task Comment Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/Tasks/{taskId}/comments` | Retrieve task comments |
| GET | `/api/Tasks/{taskId}/comments/{id}` | Retrieve a specific comment |
| POST | `/api/Tasks/{taskId}/comments` | Create a comment |
| PUT | `/api/Tasks/{taskId}/comments/{id}` | Update an owned comment |
| DELETE | `/api/Tasks/{taskId}/comments/{id}` | Delete an authorized comment |

### Task Attachment Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/Tasks/{taskId}/attachments` | Retrieve task attachments |
| GET | `/api/Tasks/{taskId}/attachments/{id}` | Retrieve attachment metadata |
| POST | `/api/Tasks/{taskId}/attachments` | Upload an attachment |
| GET | `/api/Tasks/{taskId}/attachments/{id}/download` | Download an attachment |
| DELETE | `/api/Tasks/{taskId}/attachments/{id}` | Delete an attachment |

## Security

TaskFlow includes multiple security mechanisms:

- JWT authentication
- Secure password hashing
- Role-based access control
- Company-level data isolation
- Project membership validation
- Resource ownership validation
- Active user account validation
- Server-side request validation
- Controlled task status transitions
- Comment ownership protection
- File upload validation
- Private file storage
- Global exception handling
- Transaction-based protection for critical operations
- Angular route guards
- Centralized HTTP error handling

Frontend permission checks improve the user experience, while the backend remains responsible for enforcing authorization.

Sensitive configuration files, credentials, JWT signing keys, and uploaded files must remain excluded from source control.

Additional security reviews and automated tests are planned before production deployment.

## Testing & Quality Assurance

Manual testing has been performed using Swagger UI and the Angular application during development.

### Backend Testing

- Authentication and JWT validation
- User management
- Project management
- Project membership
- Task management
- Task status transitions
- Task comments
- Task attachments
- Dashboard APIs
- Permission validation

### Frontend Testing

| Module | Status |
|---|---|
| Authentication & Authorization | Passed |
| Dashboard | Passed |
| User Management | Passed |
| Project Management | Passed |
| Project Details | Passed |
| Project Members Management | Passed |
| Project Statistics | Passed |
| Task Creation | Passed |
| Task Editing | Passed |
| Task Assignment & Reassignment | Passed |
| Task Status Workflow | Passed |
| Task Deletion | Passed — cascade integration pending |
| Task Details | Passed |
| Task Comments | Passed |
| Task Attachments | Pending |
| Project Tasks Integration | Pending |
| My Tasks | Pending |

### Task Comments Test Results

All ten planned manual test groups were completed successfully during development.

| Test | Result |
|---|---|
| Create Comment | Passed |
| Comment Validation | Passed |
| Edit Comment | Passed |
| Delete Comment | Passed |
| Admin Permissions | Passed |
| Project Manager Permissions | Passed |
| Regular Manager Permissions | Passed |
| Employee Permissions | Passed |
| Data Persistence & Navigation | Passed |
| Error Handling & Responsive Design | Passed |

### Additional Validation

- Browser refresh and navigation
- Data persistence
- Permission-based UI controls
- API connection failure handling
- Error recovery
- Form validation
- Desktop and mobile responsiveness
- Angular build validation

These results represent manual development testing and do not constitute automated test coverage or a complete security audit.

End-to-end cascade deletion testing, automated API testing, automated frontend testing, and final production security reviews remain pending.

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- .NET SDK compatible with the backend project
- SQL Server
- Entity Framework Core CLI
- Node.js compatible with the Angular project
- npm
- Angular CLI
- Git

### Clone the Repository

```bash
git clone https://github.com/AboodAbualrub03/TaskFlow.git
cd TaskFlow
```

### Backend Setup

Navigate to the backend directory:

```bash
cd TaskFlow.Api
```

Restore dependencies:

```bash
dotnet restore
```

Configure the following settings using local configuration, .NET User Secrets, or environment variables:

- SQL Server connection string
- JWT signing key
- JWT issuer and audience
- Initial administrator credentials

Use configuration keys that match the backend implementation.

Sensitive local configuration files are not included in the repository.

Apply database migrations:

```bash
dotnet ef database update
```

Run the backend:

```bash
dotnet run --launch-profile https
```

Expected development API URL:

```text
https://localhost:7033/api
```

The actual URL depends on the local launch configuration.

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

Open the application:

```text
http://localhost:4200
```

Make sure the backend is running and the Angular environment configuration points to the correct API URL.

### Frontend Build

```bash
ng build
```

## Development Roadmap

### Backend

- [x] Database design and entity configurations
- [x] Authentication and authorization
- [x] JWT security validation
- [x] Company-level data isolation
- [x] User management
- [x] Project management
- [x] Project members management
- [x] Task management
- [x] Task assignment and reassignment
- [x] Task status workflow
- [x] Task comments
- [x] Task attachments
- [x] Private file storage service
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
- [x] Projects management
- [x] Project details
- [x] Project members management
- [x] Project statistics integration
- [x] Tasks management
- [x] Create tasks
- [x] Edit tasks
- [x] Assign and reassign tasks
- [x] Task status workflow
- [x] Delete tasks
- [x] Task actions component
- [x] Task details workspace
- [x] Task comments management
- [x] Comment permissions
- [x] Comment validation
- [x] Task comments manual testing
- [ ] Task attachments management
- [ ] Project tasks integration
- [ ] My Tasks page
- [ ] User profile
- [ ] Final UI and responsive improvements
- [ ] Automated frontend testing

### Final Integration

- [ ] End-to-end cascade deletion testing
- [ ] Statistics scope consistency
- [ ] Date and UTC consistency review
- [ ] Final permissions review
- [ ] Final code cleanup
- [ ] Production build verification
- [ ] Final documentation

### Deployment

- [ ] Production environment configuration
- [ ] Database deployment
- [ ] Backend deployment
- [ ] Frontend deployment
- [ ] CI/CD pipeline

## Future Enhancements

- Kanban board with drag-and-drop functionality
- Real-time notifications using SignalR
- Activity and audit logs
- Advanced reporting and analytics
- Excel and PDF exports
- Email notifications
- Dark mode
- Docker support

## Development Goals

This project focuses on applying professional software development practices, including:

- Separation of concerns
- SOLID principles
- Dependency injection
- Reusable components
- Clean and maintainable code
- RESTful API design
- Secure authentication and authorization
- Multi-tenant application architecture
- Server-side validation
- Consistent user experience
- Incremental development and manual testing

## Author

**Yazan Amjad Abu Baker**

Full-Stack Software Development Project

---

**TaskFlow — Your work. Your team. One workspace.**
