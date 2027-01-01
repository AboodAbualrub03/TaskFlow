export interface List<T> {

    items: T[];
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;

}

export interface PaginationSearch {

    pageNumber?: number;
    pageSize?: number;
    sortBy?: string;
    sortDescending?: boolean;

}