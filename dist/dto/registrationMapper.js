class RegistrationMapper {
    toListDTO(registration) {
        const latestData = registration.registrationData;
        return {
            id: registration.id,
            fullName: latestData.fullName,
            nik: latestData.nik,
            dateOfBirth: latestData.dateOfBirth,
            gender: latestData.gender,
            programChoice1Faculty: latestData.programChoice1Faculty,
            programChoice1Major: latestData.programChoice1Major,
            feedback: latestData.feedback,
            createdAt: latestData.createdAt,
            status: registration.status,
            isLocked: registration.isLocked,
            isPersonalDataLocked: registration.isLocked,
        };
    }
    toListResponse(registrations, pagination) {
        return {
            data: registrations.map((reg) => this.toListDTO(reg)),
            pagination: {
                skip: pagination.skip,
                take: pagination.take,
                total: pagination.total,
                hasMore: pagination.skip + pagination.take < pagination.total,
            },
        };
    }
    toDetailDTO(registration) {
        const latestData = registration.registrationData;
        if (!latestData) {
            return null;
        }
        return {
            id: registration.id,
            fullName: latestData.fullName,
            nik: latestData.nik,
            birthPlace: latestData.birthPlace ?? null,
            dateOfBirth: latestData.dateOfBirth,
            gender: latestData.gender,
            motherName: latestData.motherName ?? null,
            nationality: latestData.nationality ?? null,
            academicTitle: latestData.academicTitle ?? null,
            lastDiplomaName: latestData.lastDiplomaName ?? null,
            phoneNumber: latestData.phoneNumber ?? null,
            whatsappNumber: latestData.whatsappNumber ?? null,
            telegramNumber: latestData.telegramNumber ?? null,
            telegramUsername: latestData.telegramUsername ?? null,
            lineNumber: latestData.lineNumber ?? null,
            lineId: latestData.lineId ?? null,
            checkDisclaimer: latestData.checkDisclaimer ?? null,
            addressOrigin: latestData.addressOrigin ?? null,
            countryOrigin: latestData.countryOrigin ?? null,
            provinceOrigin: latestData.provinceOrigin ?? null,
            cityOrigin: latestData.cityOrigin ?? null,
            postalCodeOrigin: latestData.postalCodeOrigin ?? null,
            schoolProvince: latestData.schoolProvince ?? null,
            schoolCity: latestData.schoolCity ?? null,
            schoolName: latestData.schoolName ?? null,
            schoolNameOther: latestData.schoolNameOther ?? null,
            schoolMajor: latestData.schoolMajor ?? null,
            schoolDuration: latestData.schoolDuration ?? null,
            classType: latestData.classType ?? null,
            schoolYearStart: latestData.schoolYearStart ?? null,
            schoolYearEnd: latestData.schoolYearEnd ?? null,
            utbkNumber: latestData.utbkNumber ?? null,
            nisn: latestData.nisn ?? null,
            npsn: latestData.npsn ?? null,
            isDisabled: latestData.isDisabled ?? null,
            disabilityDetail: latestData.disabilityDetail ?? null,
            programChoice1Faculty: latestData.programChoice1Faculty,
            programChoice1Major: latestData.programChoice1Major,
            programChoice2Faculty: latestData.programChoice2Faculty ?? null,
            programChoice2Major: latestData.programChoice2Major ?? null,
            filesSchemaId: latestData.filesSchemaId ?? null,
            feedback: latestData.feedback,
            createdAt: latestData.createdAt,
            status: registration.status,
            isLocked: registration.isLocked,
            isPersonalDataLocked: registration.isLocked,
        };
    }
    toFeedbackDTO(feedbackData) {
        return {
            id: feedbackData.id,
            feedback: feedbackData.feedback,
            feedbackBy: feedbackData.feedbackBy,
        };
    }
}
export default new RegistrationMapper();
