import prisma from '../utils/prisma.js';
import { RegistrationStatus } from '../enums/RegistrationResultStatus.js';
class StudentRegistrationResultService {
    async getRegistrationResult(userId) {
        const registration = await prisma.registration.findUnique({
            where: { userId },
            include: {
                registrationData: {
                    select: {
                        feedback: true,
                        feedbackBy: true,
                        feedbackUser: {
                            select: {
                                email: true,
                            },
                        },
                    },
                },
            },
        });
        if (!registration) {
            return null;
        }
        const response = {
            result: registration.status,
            feedback: null,
            feedbackBy: null,
            isLocked: registration.isLocked,
            isPersonalDataLocked: registration.isLocked,
        };
        if (registration.status === RegistrationStatus.FAILED &&
            registration.registrationData) {
            const latestData = registration.registrationData[0];
            if (latestData) {
                response.feedback = latestData.feedback;
                response.feedbackBy =
                    latestData.feedbackUser?.email || null;
            }
        }
        return response;
    }
}
export default new StudentRegistrationResultService();
