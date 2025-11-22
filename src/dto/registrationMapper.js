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
      isPersonalDataLocked: registration.isPersonalDataLocked,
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
      birthPlace: latestData.birthPlace,
      dateOfBirth: latestData.dateOfBirth,
      gender: latestData.gender,
      motherName: latestData.motherName,
      nationality: latestData.nationality,
      academicTitle: latestData.academicTitle,
      lastDiplomaName: latestData.lastDiplomaName,
      phoneNumber: latestData.phoneNumber,
      whatsappNumber: latestData.whatsappNumber,
      telegramNumber: latestData.telegramNumber,
      telegramUsername: latestData.telegramUsername,
      lineNumber: latestData.lineNumber,
      lineId: latestData.lineId,
      checkDisclaimer: latestData.checkDisclaimer,
      addressOrigin: latestData.addressOrigin,
      countryOrigin: latestData.countryOrigin,
      provinceOrigin: latestData.provinceOrigin,
      cityOrigin: latestData.cityOrigin,
      postalCodeOrigin: latestData.postalCodeOrigin,
      schoolProvince: latestData.schoolProvince,
      schoolCity: latestData.schoolCity,
      schoolName: latestData.schoolName,
      schoolNameOther: latestData.schoolNameOther,
      schoolMajor: latestData.schoolMajor,
      schoolDuration: latestData.schoolDuration,
      classType: latestData.classType,
      schoolYearStart: latestData.schoolYearStart,
      schoolYearEnd: latestData.schoolYearEnd,
      utbkNumber: latestData.utbkNumber,
      nisn: latestData.nisn,
      npsn: latestData.npsn,
      isDisabled: latestData.isDisabled,
      disabilityDetail: latestData.disabilityDetail,
      programChoice1Faculty: latestData.programChoice1Faculty,
      programChoice1Major: latestData.programChoice1Major,
      programChoice2Faculty: latestData.programChoice2Faculty,
      programChoice2Major: latestData.programChoice2Major,
      filesSchemaId: latestData.filesSchemaId,
      feedback: latestData.feedback,
      createdAt: latestData.createdAt,
      status: registration.status,
      isLocked: registration.isLocked,
      isPersonalDataLocked: registration.isPersonalDataLocked,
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
