interface FileData {
    originalName: string;
    filename: string;
    mimetype: string;
    size: number;
    path: string;
    uploadedBy?: number | null;
    documentType?: string | null;
    description?: string | null;
}
export declare function connectDatabase(): Promise<boolean>;
export declare class FileService {
    saveFileMetadata(fileData: FileData): Promise<any>;
    getFileMetadata(fileId: string | number): Promise<any>;
    getMultipleFiles(fileIds: Array<string | number>): Promise<any[]>;
    deleteFileMetadata(fileId: string | number): Promise<boolean>;
    getFilesByUser(userId: number): Promise<any[]>;
}
declare const _default: FileService;
export default _default;
//# sourceMappingURL=fileService.d.ts.map