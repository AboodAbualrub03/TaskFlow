import { ProjectMemberRole } from '../enums/project-member-role.enum';

export interface ProjectMember {

    id: number;
    projectId: number;
    userId: number;
    firstName: string;
    lastName: string;
    email: string;
    userRole: string;
    projectRole: string;
    isActive: boolean;
    joinedAt: string;

}

export interface AddProjectMember {

    userId: number;
    role: ProjectMemberRole;

}

export interface UpdateProjectMemberRole {

    role: ProjectMemberRole;

}