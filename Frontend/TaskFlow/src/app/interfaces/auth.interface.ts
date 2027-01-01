export interface Login {

    email: string;
    password: string;

}

export interface Register {

    firstName: string;
    lastName: string;
    email: string;
    password: string;

}

export interface AuthResponse {

    userId: number;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    token: string;
    expiresAt: string;

}