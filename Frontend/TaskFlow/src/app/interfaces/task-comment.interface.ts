export interface TaskComment {

    id: number;
    content: string;
    workTaskId: number;
    userId: number;
    userName: string;
    userRole: string;
    createdAt: string;
    updatedAt: string | null;

}

export interface CreateTaskComment {

    content: string;

}

export interface UpdateTaskComment {

    content: string;

}