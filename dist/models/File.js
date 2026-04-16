import mongoose from 'mongoose';
const fileSchema = new mongoose.Schema({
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
}, {
    timestamps: true,
});
const File = mongoose.model('File', fileSchema);
export default File;
