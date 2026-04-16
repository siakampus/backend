import mongoose from 'mongoose';

interface FileSchema {
  kk_file_path?: string | null;
  ktp_file_path?: string | null;
  akta_file_path?: string | null;
  ijazah_file_path?: string | null;
  timestamps: true;
}

const fileSchema = new mongoose.Schema<FileSchema>(
  {
    kk_file_path: {
      type: String,
      required: false,
    },
    ktp_file_path: {
      type: String,
      required: false,
    },
    akta_file_path: {
      type: String,
      required: false,
    },
    ijazah_file_path: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  },
);

const File = mongoose.model<FileSchema>('File', fileSchema);

export default File;
