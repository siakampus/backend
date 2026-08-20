import prisma from '../utils/prisma.js';
import { connectToMongoDB, File } from '../utils/mongodb.js';
import { AppError } from '../middleware/errorHandler.js';

interface RegistrationDataRecord {
  id: number;
  userId: number;
  nik: string | null;
  fullName: string;
  lastDiplomaName: string | null;
  birthPlace: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  motherName: string | null;
  nationality: string | null;
  addressOrigin: string | null;
  countryOrigin: string | null;
  filesSchemaId: string | null;
  phoneNumber: string | null;
  whatsappNumber: string | null;
  telegramNumber: string | null;
  telegramUsername: string | null;
  lineNumber: string | null;
  lineId: string | null;
}

interface UserRecord {
  id: number;
  email: string;
  role: string;
}

interface RegistrationFetchResult {
  registrationData: RegistrationDataRecord;
  user: UserRecord;
}

interface UpdateData {
  [key: string]: any;
}

export class PersonalDataService {
  private prisma: any;

  constructor(prismaClient: any = prisma) {
    this.prisma = prismaClient;
  }

  async fetchUserRegistrationData(
    userId: number,
  ): Promise<RegistrationFetchResult | null> {
    try {
      const registrationData = await this.prisma.registrationData.findUnique({
        where: { userId },
        include: {
          user: true,
        },
      });

      if (!registrationData) {
        return null;
      }

      return {
        registrationData: registrationData,
        user: registrationData.user,
      };
    } catch (error) {
      console.error('Error fetching user registration data:', error);
      return null;
    }
  }

  async fetchPersonalData(userId: number): Promise<any> {
    const result = await this.fetchUserRegistrationData(userId);
    if (!result) {
      return null;
    }

    const { registrationData } = result;
    return {
      nik: registrationData.nik,
      fullName: registrationData.fullName,
      lastDiplomaName: registrationData.lastDiplomaName,
      birthPlace: registrationData.birthPlace,
      dateOfBirth: registrationData.dateOfBirth,
      gender: registrationData.gender,
      motherName: registrationData.motherName,
      nationality: registrationData.nationality,
      addressOrigin: registrationData.addressOrigin,
      countryOrigin: registrationData.countryOrigin,
    };
  }

  // ── Type-aware admission data (used by /admissiondata/:type) ──────────────
  // type "1" → identity + education + family
  // type "2" → contact + address
  // type "3" → documents (file uploads)

  private async ensureUnlockedRegistration(userId: number): Promise<any> {
    const registrationData = await this.prisma.registrationData.findUnique({
      where: { userId },
    });
    if (!registrationData) {
      throw new AppError('User registration data not found', 404);
    }

    const registration = await this.prisma.registration.findUnique({
      where: { userId },
      select: { isLocked: true },
    });
    if (registration && registration.isLocked) {
      throw new AppError('Personal data is locked and cannot be edited', 403);
    }
    return registrationData;
  }

  // Fetch admission data shaped per section type. Never throws for missing
  // data — returns an empty object so the frontend can render a blank form.
  async fetchAdmissionDataByType(userId: number, type: string): Promise<any> {
    const rd = await this.prisma.registrationData.findUnique({
      where: { userId },
    });
    if (!rd) return {};

    if (type === '2') {
      return {
        email: rd.email ?? null,
        phoneNumber: rd.phoneNumber ?? null,
        address: rd.address ?? null,
        province: rd.province ?? null,
        city: rd.city ?? null,
        postalCode: rd.postalCode ?? null,
        programChoice1Faculty: rd.programChoice1Faculty ?? null,
        programChoice1Major: rd.programChoice1Major ?? null,
        programChoice2Faculty: rd.programChoice2Faculty ?? null,
        programChoice2Major: rd.programChoice2Major ?? null,
      };
    }

    if (type === '3') {
      return {
        photo_url: rd.photoFileUrl ?? null,
        photo_file: rd.photoFileUrl ? rd.photoFileUrl.split('/').pop() : null,
        raport_url: rd.raportFileUrl ?? null,
        raport_file: rd.raportFileUrl ? rd.raportFileUrl.split('/').pop() : null,
        kk_url: rd.kkFileUrl ?? null,
        kk_file: rd.kkFileUrl ? rd.kkFileUrl.split('/').pop() : null,
        ijazah_url: rd.ijazahFileUrl ?? null,
        ijazah_file: rd.ijazahFileUrl ? rd.ijazahFileUrl.split('/').pop() : null,
      };
    }

    // Default: type "1" — identity + education + family
    return {
      fullName: rd.fullName ?? null,
      nik: rd.nik ?? null,
      birthPlace: rd.birthPlace ?? null,
      dateOfBirth: rd.dateOfBirth ?? null,
      gender: rd.gender ?? null,
      religion: rd.religion ?? null,
      schoolOrigin: rd.schoolOrigin ?? null,
      major: rd.major ?? null,
      graduationYear: rd.graduationYear ?? null,
      nationalExamScore: rd.nationalExamScore ?? null,
      fatherName: rd.fatherName ?? null,
      fatherOccupation: rd.fatherOccupation ?? null,
      motherName: rd.motherName ?? null,
      motherOccupation: rd.motherOccupation ?? null,
      parentIncome: rd.parentIncome ?? null,
      parentPhoneNumber: rd.parentPhoneNumber ?? null,
      bloodType: rd.bloodType ?? null,
      height: rd.height ?? null,
      weight: rd.weight ?? null,
      disability: rd.disability ?? null,
    };
  }

  // Update admission data for a given section type. Returns the freshly
  // stored slice so the controller can echo it back to the client.
  async updateAdmissionDataByType(
    userId: number,
    type: string,
    data: UpdateData,
    files?: Record<string, Express.Multer.File[]>,
  ): Promise<any> {
    const registrationData = await this.ensureUnlockedRegistration(userId);

    const set: UpdateData = { updatedBy: userId };

    if (type === '2') {
      // Contact + address + program choices. Email lives on the same row (denormalised copy).
      const map: Record<string, string> = {
        email: 'email',
        phoneNumber: 'phoneNumber',
        address: 'address',
        province: 'province',
        city: 'city',
        postalCode: 'postalCode',
        programChoice1Faculty: 'programChoice1Faculty',
        programChoice1Major: 'programChoice1Major',
        programChoice2Faculty: 'programChoice2Faculty',
        programChoice2Major: 'programChoice2Major',
      };
      for (const [key, col] of Object.entries(map)) {
        if (data[key] !== undefined) set[col] = data[key];
      }
    } else if (type === '3') {
      // Documents. The route stores uploads on disk / storage and passes the
      // resulting public paths here; fall back to any *_url fields in body.
      const fileMap: Record<string, string> = {
        photo_file: 'photoFileUrl',
        raport_file: 'raportFileUrl',
        kk_file: 'kkFileUrl',
        ijazah_file: 'ijazahFileUrl',
      };
      if (files) {
        for (const [field, col] of Object.entries(fileMap)) {
          const f = files[field]?.[0];
          if (f) {
            // multer diskStorage saves to ./uploads and exposes `filename`;
            // /uploads is served statically, so build a public URL.
            const publicUrl = f.filename
              ? `/uploads/${f.filename}`
              : ((f as any).path ?? null);
            set[col] = publicUrl;
          }
        }
      }
      // Also accept explicit URL strings (e.g. pre-uploaded to object storage)
      const urlMap: Record<string, string> = {
        photo_url: 'photoFileUrl',
        raport_url: 'raportFileUrl',
        kk_url: 'kkFileUrl',
        ijazah_url: 'ijazahFileUrl',
      };
      for (const [key, col] of Object.entries(urlMap)) {
        if (data[key] !== undefined) set[col] = data[key];
      }
    } else {
      // type "1" — identity + education + family
      const map: Record<string, string> = {
        fullName: 'fullName',
        nik: 'nik',
        birthPlace: 'birthPlace',
        gender: 'gender',
        religion: 'religion',
        schoolOrigin: 'schoolOrigin',
        major: 'major',
        nationalExamScore: 'nationalExamScore',
        fatherName: 'fatherName',
        fatherOccupation: 'fatherOccupation',
        motherName: 'motherName',
        motherOccupation: 'motherOccupation',
        parentIncome: 'parentIncome',
        parentPhoneNumber: 'parentPhoneNumber',
        bloodType: 'bloodType',
        height: 'height',
        weight: 'weight',
        disability: 'disability',
      };
      for (const [key, col] of Object.entries(map)) {
        if (data[key] !== undefined) set[col] = data[key];
      }
      if (data.dateOfBirth !== undefined) {
        set.dateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth) : null;
      }
      if (data.graduationYear !== undefined) {
        const gy = parseInt(String(data.graduationYear), 10);
        set.graduationYear = Number.isNaN(gy) ? null : gy;
      }
    }

    await this.prisma.registrationData.update({
      where: { id: registrationData.id },
      data: set,
    });

    return this.fetchAdmissionDataByType(userId, type);
  }


  async fetchContactData(userId: number): Promise<any> {
    const result = await this.fetchUserRegistrationData(userId);
    if (!result) {
      return null;
    }

    const { registrationData, user } = result;
    return {
      email: user.email,
      phoneNumber: registrationData.phoneNumber,
      whatsappNumber: registrationData.whatsappNumber,
      telegramNumber: registrationData.telegramNumber,
      telegramUsername: registrationData.telegramUsername,
      lineNumber: registrationData.lineNumber,
      lineId: registrationData.lineId,
    };
  }

  async fetchDocumentData(userId: number): Promise<any> {
    const result = await this.fetchUserRegistrationData(userId);
    if (!result) {
      return null;
    }

    const { registrationData } = result;
    if (!registrationData.filesSchemaId) {
      return {
        kk_file_path: null,
        ktp_file_path: null,
      };
    }

    await connectToMongoDB();
    const fileDoc = await File.findById(registrationData.filesSchemaId);

    if (!fileDoc) {
      return {
        kk_file_path: null,
        ktp_file_path: null,
      };
    }

    return {
      kk_file_path: fileDoc.kk_file_path || null,
      ktp_file_path: fileDoc.ktp_file_path || null,
    };
  }

  async updatePersonalData(userId: number, data: UpdateData): Promise<any> {
    const result = await this.fetchUserRegistrationData(userId);
    if (!result) {
      throw new Error('User registration data not found');
    }

    const { registrationData } = result;

    // Check if personal data is locked from Registration table
    const registration = await this.prisma.registration.findUnique({
      where: { userId },
      select: { isLocked: true },
    });

    if (registration && registration.isLocked) {
      throw new AppError('Personal data is locked and cannot be edited', 403);
    }

    const updateData: UpdateData = {};

    if (data.nik !== undefined) updateData.nik = data.nik;
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.lastDiplomaName !== undefined)
      updateData.lastDiplomaName = data.lastDiplomaName;
    if (data.birthPlace !== undefined) updateData.birthPlace = data.birthPlace;
    if (data.dateOfBirth !== undefined)
      updateData.dateOfBirth = data.dateOfBirth
        ? new Date(data.dateOfBirth)
        : null;
    if (data.gender !== undefined) updateData.gender = data.gender;
    if (data.motherName !== undefined) updateData.motherName = data.motherName;
    if (data.nationality !== undefined)
      updateData.nationality = data.nationality;
    if (data.addressOrigin !== undefined)
      updateData.addressOrigin = data.addressOrigin;
    if (data.countryOrigin !== undefined)
      updateData.countryOrigin = data.countryOrigin;

    updateData.updatedBy = userId;

    const updated = await this.prisma.registrationData.update({
      where: { id: registrationData.id },
      data: updateData,
    });

    return {
      nik: updated.nik,
      fullName: updated.fullName,
      lastDiplomaName: updated.lastDiplomaName,
      birthPlace: updated.birthPlace,
      dateOfBirth: updated.dateOfBirth,
      gender: updated.gender,
      motherName: updated.motherName,
      nationality: updated.nationality,
      addressOrigin: updated.addressOrigin,
      countryOrigin: updated.countryOrigin,
    };
  }

  async updateContactData(userId: number, data: UpdateData): Promise<any> {
    const result = await this.fetchUserRegistrationData(userId);
    if (!result) {
      throw new Error('User registration data not found');
    }

    const { registrationData } = result;

    // Check if personal data is locked from Registration table
    const registration = await this.prisma.registration.findUnique({
      where: { userId },
      select: { isLocked: true },
    });

    if (registration && registration.isLocked) {
      throw new AppError('Personal data is locked and cannot be edited', 403);
    }

    const updateData: UpdateData = {};

    if (data.phoneNumber !== undefined)
      updateData.phoneNumber = data.phoneNumber;
    if (data.whatsappNumber !== undefined)
      updateData.whatsappNumber = data.whatsappNumber;
    if (data.telegramNumber !== undefined)
      updateData.telegramNumber = data.telegramNumber;
    if (data.telegramUsername !== undefined)
      updateData.telegramUsername = data.telegramUsername;
    if (data.lineNumber !== undefined) updateData.lineNumber = data.lineNumber;
    if (data.lineId !== undefined) updateData.lineId = data.lineId;

    updateData.updatedBy = userId;

    const updated = await this.prisma.registrationData.update({
      where: { id: registrationData.id },
      data: updateData,
    });

    let userEmail = result.user.email;
    if (data.email !== undefined && data.email !== userEmail) {
      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: { email: data.email },
      });
      userEmail = updatedUser.email;
    }

    return {
      email: userEmail,
      phoneNumber: updated.phoneNumber,
      whatsappNumber: updated.whatsappNumber,
      telegramNumber: updated.telegramNumber,
      telegramUsername: updated.telegramUsername,
      lineNumber: updated.lineNumber,
      lineId: updated.lineId,
    };
  }

  async updateDocumentData(userId: number, data: UpdateData): Promise<any> {
    const result = await this.fetchUserRegistrationData(userId);
    if (!result) {
      throw new Error('User registration data not found');
    }

    const { registrationData } = result;

    // Check if personal data is locked from Registration table
    const registration = await this.prisma.registration.findUnique({
      where: { userId },
      select: { isLocked: true },
    });

    if (registration && registration.isLocked) {
      throw new AppError('Personal data is locked and cannot be edited', 403);
    }
    await connectToMongoDB();

    let fileDoc: any;
    if (registrationData.filesSchemaId) {
      fileDoc = await File.findById(registrationData.filesSchemaId);
    }

    if (!fileDoc) {
      fileDoc = new File({
        kk_file_path: data.kk_file_path || null,
        ktp_file_path: data.ktp_file_path || null,
      });
      await fileDoc.save();

      await this.prisma.registrationData.update({
        where: { id: registrationData.id },
        data: { filesSchemaId: fileDoc._id.toString() },
      });
    } else {
      if (data.kk_file_path !== undefined)
        fileDoc.kk_file_path = data.kk_file_path;
      if (data.ktp_file_path !== undefined)
        fileDoc.ktp_file_path = data.ktp_file_path;
      await fileDoc.save();
    }

    return {
      kk_file_path: fileDoc.kk_file_path || null,
      ktp_file_path: fileDoc.ktp_file_path || null,
    };
  }

  async lockPersonalData(userId: number): Promise<any> {
    // Get registration data first
    const registrationData = await this.prisma.registrationData.findUnique({
      where: { userId },
    });

    if (!registrationData) {
      throw new Error('Registration data not found');
    }

    // Check registration table for lock status
    const registration = await this.prisma.registration.findUnique({
      where: { userId },
    });

    if (!registration) {
      throw new Error('Registration not found');
    }

    if (registration.isLocked) {
      throw new Error('Registration data is already locked');
    }

    // Update registration table with lock status and link to registration data
    await this.prisma.registration.update({
      where: { userId },
      data: {
        isLocked: true,
      },
    });

    return {
      success: true,
      message: 'Personal data locked successfully',
      isLocked: true,
    };
  }

  async unlockPersonalData(userId: number): Promise<any> {
    const registration = await this.prisma.registration.findUnique({
      where: { userId },
    });

    if (!registration) {
      throw new AppError('Registration not found', 404);
    }

    if (!registration.isLocked) {
      throw new AppError('Registration data is not locked', 400);
    }

    await this.prisma.registration.update({
      where: { userId },
      data: {
        isLocked: false,
      },
    });

    return {
      success: true,
      message: 'Personal data unlocked successfully',
      isLocked: false,
    };
  }

  async getPersonalDataLockStatus(userId: number): Promise<boolean | null> {
    const registration = await prisma.registration.findUnique({
      where: { userId },
      select: {
        isLocked: true,
      },
    });

    if (!registration) {
      return null;
    }

    return registration.isLocked || false;
  }
}

export default new PersonalDataService(prisma);
