export interface TaskAttachment {

    id: number;
    fileName: string;
    contentType: string;
    fileSize: number;
    workTaskId: number;
    uploadedByUserId: number;
    uploadedByUserName: string;
    uploadedAt: string;

}

export interface UploadTaskAttachment {

    file: File;

}