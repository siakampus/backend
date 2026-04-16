import prisma from '../utils/prisma.js';
class AdminRegistrationConfigService {
    async getFullConfig() {
        const sections = await prisma.registrationSection.findMany({
            include: {
                subsections: {
                    include: {
                        fields: {
                            select: {
                                id: true,
                                fieldName: true,
                                displayLabel: true,
                                isVisible: true,
                                isRequired: true,
                            },
                        },
                    },
                },
                fields: {
                    where: { subsectionId: null },
                    select: {
                        id: true,
                        fieldName: true,
                        displayLabel: true,
                        isVisible: true,
                        isRequired: true,
                    },
                },
            },
            orderBy: { id: 'asc' },
        });
        return { sections };
    }
    async updateFieldVisibility(fieldId, isVisible) {
        return await prisma.registrationFieldConfig.update({
            where: { id: fieldId },
            data: { isVisible },
        });
    }
    async bulkUpdateFieldRequired(fields) {
        if (!fields || !Array.isArray(fields) || fields.length === 0) {
            throw new Error('Fields array is required and must not be empty');
        }
        const fieldIds = fields.map((f) => f.id);
        const existingFields = await prisma.registrationFieldConfig.findMany({
            where: { id: { in: fieldIds } },
            select: { id: true },
        });
        const existingIds = existingFields.map((f) => f.id);
        const missingIds = fieldIds.filter((id) => !existingIds.includes(id));
        if (missingIds.length > 0) {
            throw new Error(`Fields not found: ${missingIds.join(', ')}`);
        }
        return await prisma.$transaction(fields.map((field) => prisma.registrationFieldConfig.update({
            where: { id: field.id },
            data: { isRequired: field.isRequired },
        })));
    }
    async updateSubsectionVisibility(subsectionId, isVisible, cascade = false) {
        if (!cascade) {
            return await prisma.registrationSubsection.update({
                where: { id: subsectionId },
                data: { isVisible },
            });
        }
        return await prisma.$transaction(async (tx) => {
            await tx.registrationSubsection.update({
                where: { id: subsectionId },
                data: { isVisible },
            });
            await tx.registrationFieldConfig.updateMany({
                where: { subsectionId },
                data: { isVisible },
            });
        });
    }
    async updateSectionVisibility(sectionId, isVisible, cascade = false) {
        if (!cascade) {
            return await prisma.registrationSection.update({
                where: { id: sectionId },
                data: { isVisible },
            });
        }
        return await prisma.$transaction(async (tx) => {
            await tx.registrationSection.update({
                where: { id: sectionId },
                data: { isVisible },
            });
            const subsections = await tx.registrationSubsection.findMany({
                where: { sectionId },
                select: { id: true },
            });
            const subsectionIds = subsections.map((s) => s.id);
            await tx.registrationSubsection.updateMany({
                where: { sectionId },
                data: { isVisible },
            });
            await tx.registrationFieldConfig.updateMany({
                where: {
                    OR: [
                        { subsectionId: { in: subsectionIds } },
                        { sectionId, subsectionId: null },
                    ],
                },
                data: { isVisible },
            });
        });
    }
    async multiUpdateVisibility(payload) {
        const { sections = [], subsections = [], fields = [], cascade = false, } = payload;
        if (!sections.length && !subsections.length && !fields.length) {
            throw new Error('No updates provided');
        }
        const sectionIds = sections.map((s) => s.id);
        const subsectionIds = subsections.map((s) => s.id);
        const fieldIds = fields.map((f) => f.id);
        const [existingSections, existingSubsections, existingFields] = await Promise.all([
            sectionIds.length
                ? prisma.registrationSection.findMany({
                    where: { id: { in: sectionIds } },
                })
                : [],
            subsectionIds.length
                ? prisma.registrationSubsection.findMany({
                    where: { id: { in: subsectionIds } },
                })
                : [],
            fieldIds.length
                ? prisma.registrationFieldConfig.findMany({
                    where: { id: { in: fieldIds } },
                })
                : [],
        ]);
        const foundSectionIds = existingSections.map((s) => s.id);
        const foundSubsectionIds = existingSubsections.map((s) => s.id);
        const foundFieldIds = existingFields.map((f) => f.id);
        const missingSections = sectionIds.filter((id) => !foundSectionIds.includes(id));
        const missingSubsections = subsectionIds.filter((id) => !foundSubsectionIds.includes(id));
        const missingFields = fieldIds.filter((id) => !foundFieldIds.includes(id));
        if (missingSections.length ||
            missingSubsections.length ||
            missingFields.length) {
            const errors = [];
            if (missingSections.length)
                errors.push(`Sections not found: ${missingSections.join(', ')}`);
            if (missingSubsections.length)
                errors.push(`Subsections not found: ${missingSubsections.join(', ')}`);
            if (missingFields.length)
                errors.push(`Fields not found: ${missingFields.join(', ')}`);
            throw new Error(errors.join('; '));
        }
        return await prisma.$transaction(async (tx) => {
            for (const section of sections) {
                if (cascade) {
                    await tx.registrationSection.update({
                        where: { id: section.id },
                        data: { isVisible: section.isVisible },
                    });
                    const subs = await tx.registrationSubsection.findMany({
                        where: { sectionId: section.id },
                        select: { id: true },
                    });
                    const subIds = subs.map((s) => s.id);
                    await tx.registrationSubsection.updateMany({
                        where: { sectionId: section.id },
                        data: { isVisible: section.isVisible },
                    });
                    await tx.registrationFieldConfig.updateMany({
                        where: {
                            OR: [
                                { subsectionId: { in: subIds } },
                                { sectionId: section.id, subsectionId: null },
                            ],
                        },
                        data: { isVisible: section.isVisible },
                    });
                }
                else {
                    await tx.registrationSection.update({
                        where: { id: section.id },
                        data: { isVisible: section.isVisible },
                    });
                }
            }
            for (const subsection of subsections) {
                if (cascade) {
                    await tx.registrationSubsection.update({
                        where: { id: subsection.id },
                        data: { isVisible: subsection.isVisible },
                    });
                    await tx.registrationFieldConfig.updateMany({
                        where: { subsectionId: subsection.id },
                        data: { isVisible: subsection.isVisible },
                    });
                }
                else {
                    await tx.registrationSubsection.update({
                        where: { id: subsection.id },
                        data: { isVisible: subsection.isVisible },
                    });
                }
            }
            for (const field of fields) {
                await tx.registrationFieldConfig.update({
                    where: { id: field.id },
                    data: { isVisible: field.isVisible },
                });
            }
        });
    }
}
export default new AdminRegistrationConfigService();
