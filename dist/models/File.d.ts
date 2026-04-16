import mongoose from 'mongoose';
interface FileSchema {
    kk_file_path?: string | null;
    ktp_file_path?: string | null;
    akta_file_path?: string | null;
    ijazah_file_path?: string | null;
    timestamps: true;
}
declare const File: mongoose.Model<FileSchema, {}, {}, {}, mongoose.Document<unknown, {}, FileSchema, {}, {}> & FileSchema & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}, any>;
export default File;
//# sourceMappingURL=File.d.ts.map