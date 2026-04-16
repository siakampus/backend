import multer from 'multer';
import path from 'path';
const TEN_MB = 10 * 1024 * 1024;
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    },
});
const upload = multer({
    storage: storage,
    limits: { fileSize: TEN_MB },
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    },
});
function checkFileType(file, cb) {
    const filetypes = /jpeg|jpg|png|pdf|txt/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype || extname) {
        return cb(null, true);
    }
    else {
        cb(new Error('Error: Images, PDFs, and TXT only!'));
    }
}
export default upload;
