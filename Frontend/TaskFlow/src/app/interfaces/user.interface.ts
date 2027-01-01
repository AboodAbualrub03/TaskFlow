import { UserRole } from '../enums/user-role.enum';
import { PaginationSearch } from './list.interface';

export interface User {

    id: number;
    companyId: number;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string | null;

}

export interface UserSearch extends PaginationSearch {

    search?: string;
    role?: UserRole;
    isActive?: boolean;

}

export interface CreateUser {

    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: UserRole;

}

export interface UpdateUser {

    firstName: string;
    lastName: string;
    email: string;

}

export interface UpdateUserRole {

    role: UserRole;

}

export interface UpdateUserStatus {

    isActive: boolean;

}