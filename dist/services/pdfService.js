import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import personalDataService from './personalDataService.js';
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const PDF_DIR = path.join(UPLOADS_DIR, 'pdfs');
function ensurePdfDirExists() {
    if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    if (!fs.existsSync(PDF_DIR)) {
        fs.mkdirSync(PDF_DIR, { recursive: true });
    }
}
function formatDate(date) {
    if (!date)
        return '';
    const d = new Date(date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${dd}-${mm}-${yyyy}`;
}
function drawRow(doc, x, y, labelWidth, tableWidth, label, value, rowHeight = 24) {
    doc.rect(x, y, tableWidth, rowHeight).stroke();
    doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(label, x + 6, y + 6, { width: labelWidth - 10 });
    doc
        .font('Helvetica')
        .fontSize(10)
        .text(value || '', x + labelWidth + 6, y + 6, {
        width: tableWidth - labelWidth - 12,
    });
}
export async function generateParticipantPdf(userId, overrideData = null) {
    let registrationData;
    if (overrideData) {
        registrationData = overrideData;
    }
    else {
        const result = await personalDataService.fetchUserRegistrationData(userId);
        if (!result) {
            const err = new Error('Registration not found');
            err.code = 'NOT_FOUND';
            throw err;
        }
        registrationData = result.registrationData;
    }
    ensurePdfDirExists();
    const fileName = `bukti-peserta-${userId || 'anon'}-${Date.now()}.pdf`;
    const filePath = path.join(PDF_DIR, fileName);
    const publicPath = path.join('uploads', 'pdfs', fileName).replace(/\\/g, '/');
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 50 });
            const stream = fs.createWriteStream(filePath);
            doc.pipe(stream);
            const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
            doc.fillColor('#333');
            doc
                .fontSize(20)
                .font('Helvetica-Bold')
                .text('Bukti Peserta', { align: 'center' });
            doc.moveDown(0.3);
            doc
                .fontSize(10)
                .font('Helvetica')
                .fillColor('#666')
                .text('Formulir Pendaftaran Peserta - Sistem Informasi Akademik', {
                align: 'center',
            });
            doc
                .moveTo(doc.page.margins.left, doc.y + 6)
                .lineTo(doc.page.margins.left + pageWidth, doc.y + 6)
                .strokeColor('#cccccc')
                .stroke();
            doc.moveDown(1);
            const tableX = doc.page.margins.left;
            let tableY = doc.y + 10;
            const tableWidth = pageWidth;
            const labelWidth = 140;
            const rowHeight = 26;
            doc
                .rect(tableX, tableY - 6, tableWidth, 24)
                .fillOpacity(0.06)
                .fillAndStroke('#000000', '#FFFFFF');
            doc.fillOpacity(1);
            doc
                .font('Helvetica-Bold')
                .fontSize(12)
                .fillColor('#000')
                .text('Data Personal', tableX + 8, tableY - 4);
            tableY += 22;
            drawRow(doc, tableX, tableY, labelWidth, tableWidth, 'Nama', registrationData.fullName || '', rowHeight);
            tableY += rowHeight;
            const placeDob = `${registrationData.birthPlace || ''}${registrationData.dateOfBirth ? ' / ' + formatDate(registrationData.dateOfBirth) : ''}`;
            drawRow(doc, tableX, tableY, labelWidth, tableWidth, 'Tempat / Tanggal Lahir', placeDob, rowHeight);
            tableY += rowHeight;
            drawRow(doc, tableX, tableY, labelWidth, tableWidth, 'Gender', registrationData.gender || '', rowHeight);
            tableY += rowHeight;
            drawRow(doc, tableX, tableY, labelWidth, tableWidth, 'Nomor Identitas (KTP)', registrationData.nik || '', rowHeight);
            tableY += rowHeight;
            tableY += 6;
            doc
                .rect(tableX, tableY - 6, tableWidth, 24)
                .fillOpacity(0.06)
                .fillAndStroke('#000000', '#FFFFFF');
            doc.fillOpacity(1);
            doc
                .font('Helvetica-Bold')
                .fontSize(12)
                .fillColor('#000')
                .text('Pilihan Program Studi', tableX + 8, tableY - 4);
            tableY += 22;
            const prodi1 = [
                registrationData.programChoice1Faculty,
                registrationData.programChoice1Major,
            ]
                .filter(Boolean)
                .join(' - ');
            const prodi2 = [
                registrationData.programChoice2Faculty,
                registrationData.programChoice2Major,
            ]
                .filter(Boolean)
                .join(' - ');
            drawRow(doc, tableX, tableY, labelWidth, tableWidth, 'Prodi Pilihan 1', prodi1 || '-', rowHeight);
            tableY += rowHeight;
            drawRow(doc, tableX, tableY, labelWidth, tableWidth, 'Prodi Pilihan 2', prodi2 || '-', rowHeight);
            const footerY = doc.page.height - doc.page.margins.bottom - 50;
            doc
                .fontSize(9)
                .fillColor('#666')
                .text(`Generated at: ${new Date().toLocaleString()}`, tableX, footerY, {
                align: 'left',
            });
            doc
                .fontSize(9)
                .fillColor('#666')
                .text('Silakan simpan bukti ini sebagai tanda bukti pendaftaran Anda.', tableX, footerY + 12, { align: 'left' });
            doc.end();
            stream.on('finish', () => {
                resolve(publicPath);
            });
            stream.on('error', (err) => {
                reject(err);
            });
        }
        catch (error) {
            reject(error);
        }
    });
}
export default { generateParticipantPdf };
