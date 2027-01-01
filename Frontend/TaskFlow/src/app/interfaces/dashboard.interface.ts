export interface ProjectStatistics {

    totalProjects: number;
    plannedProjects: number;
    activeProjects: number;
    onHoldProjects: number;
    completedProjects: number;
    cancelledProjects: number;
    overdueProjects: number;
    completionRate: number;

}

export interface TaskStatistics {

    totalTasks: number;
    todoTasks: number;
    inProgressTasks: number;
    inReviewTasks: number;
    completedTasks: number;
    assignedTasks: number;
    unassignedTasks: number;
    overdueTasks: number;
    dueTodayTasks: number;
    dueThisWeekTasks: number;
    lowPriorityTasks: number;
    mediumPriorityTasks: number;
    highPriorityTasks: number;
    urgentPriorityTasks: number;
    completionRate: number;

}

export interface UserStatistics {

    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalAdmins: number;
    totalManagers: number;
    totalEmployees: number;

}

export interface RecentTask {

    id: number;
    title: string;
    status: string;
    priority: string;
    projectId: number;
    projectName: string;
    assignedToUserId: number | null;
    assignedToUserName: string | null;
    dueDate: string | null;
    createdAt: string;
    updatedAt: string | null;
    completedAt: string | null;
    isOverdue: boolean;

}

export interface Dashboard {

    userId: number;
    companyId: number;
    userName: string;
    role: string;
    generatedAt: string;

    projectStatistics: ProjectStatistics | null;
    taskStatistics: TaskStatistics;
    myTaskStatistics: TaskStatistics;
    userStatistics: UserStatistics | null;

    recentTasks: RecentTask[];
    myRecentTasks: RecentTask[];

}