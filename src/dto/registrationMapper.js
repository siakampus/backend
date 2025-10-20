class RegistrationMapper {
  toListDTO(registration) {
    const latestData = registration.data[0];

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
}

export default new RegistrationMapper();

