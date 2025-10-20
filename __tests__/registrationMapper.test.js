import { describe, it, expect } from '@jest/globals';
import registrationMapper from '../src/dto/registrationMapper.js';

describe('RegistrationMapper', () => {
  describe('toListDTO', () => {
    it('should map registration to DTO correctly', () => {
      const registration = {
        id: 1,
        status: 'pending',
        isLocked: false,
        isPersonalDataLocked: false,
        data: [
          {
            fullName: 'John Doe',
            nik: '1234567890123456',
            dateOfBirth: new Date('2000-01-15'),
            gender: 'male',
            programChoice1Faculty: 'Engineering',
            programChoice1Major: 'Computer Science',
            feedback: null,
            createdAt: new Date('2025-10-15'),
          },
        ],
      };

      const result = registrationMapper.toListDTO(registration);

      expect(result.id).toBe(1);
      expect(result.fullName).toBe('John Doe');
      expect(result.status).toBe('pending');
      expect(result.isLocked).toBe(false);
    });
  });

  describe('toListResponse', () => {
    it('should format list response with pagination', () => {
      const registrations = [
        {
          id: 1,
          status: 'pending',
          isLocked: false,
          isPersonalDataLocked: false,
          data: [
            {
              fullName: 'John Doe',
              nik: '1234567890123456',
              dateOfBirth: new Date('2000-01-15'),
              gender: 'male',
              programChoice1Faculty: 'Engineering',
              programChoice1Major: 'Computer Science',
              feedback: null,
              createdAt: new Date('2025-10-15'),
            },
          ],
        },
      ];

      const pagination = { skip: 0, take: 10, total: 100 };
      const result = registrationMapper.toListResponse(registrations, pagination);

      expect(result.data).toHaveLength(1);
      expect(result.pagination.hasMore).toBe(true);
    });

    it('should calculate hasMore correctly', () => {
      const pagination = { skip: 90, take: 10, total: 95 };
      const result = registrationMapper.toListResponse([], pagination);

      expect(result.pagination.hasMore).toBe(false);
    });
  });
});
