// ============================================================
// Tests: services/paymentService.ts  (mocked repository)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../repositories/paymentRepository.js', () => ({
  default: {
    findBillByNameAndUserId: vi.fn(),
    findBillByAdmissionPathAndUser: vi.fn(),
    validateUserAdmissionPath: vi.fn(),
    createPayment: vi.fn(),
    updateBillStatus: vi.fn(),
  },
}));

import paymentService from '../../services/paymentService.js';
import paymentRepository from '../../repositories/paymentRepository.js';

const mockRepo = paymentRepository as any;

const mockBill = {
  id: 1,
  name: 'REGISTRATION_PAYMENT',
  userId: 10,
  status: 'unpaid',
  payments: [],
};

describe('PaymentService.uploadPaymentProof', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 404 when bill not found', async () => {
    mockRepo.findBillByNameAndUserId.mockResolvedValue(null);
    await expect(
      paymentService.uploadPaymentProof('REGISTRATION_PAYMENT', 10, { path: '/tmp/file.pdf', id: 1 }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 400 when bill is already verified', async () => {
    mockRepo.findBillByNameAndUserId.mockResolvedValue({ ...mockBill, status: 'VERIFIED' });
    await expect(
      paymentService.uploadPaymentProof('REGISTRATION_PAYMENT', 10, { path: '/tmp/file.pdf', id: 1 }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('should create payment and update bill status', async () => {
    const mockPayment = { id: 5, billId: 1 };
    mockRepo.findBillByNameAndUserId.mockResolvedValue(mockBill);
    mockRepo.createPayment.mockResolvedValue(mockPayment);
    mockRepo.updateBillStatus.mockResolvedValue({});

    const result = await paymentService.uploadPaymentProof(
      'REGISTRATION_PAYMENT',
      10,
      { path: '/uploads/proof.pdf', id: 42 },
    );

    expect(result.payment).toEqual(mockPayment);
    expect(result.fileId).toBe(42);
    expect(mockRepo.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        billId: 1,
        paymentProofFilePath: '/uploads/proof.pdf',
        paymentProofFileId: 42,
      }),
    );
    expect(mockRepo.updateBillStatus).toHaveBeenCalledWith(1, 'PENDING_VERIFICATION');
  });
});

describe('PaymentService.getPaymentStatusByAdmissionPath', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 403 when admission path does not belong to user', async () => {
    mockRepo.validateUserAdmissionPath.mockResolvedValue(null);
    await expect(
      paymentService.getPaymentStatusByAdmissionPath('REGISTRATION_PAYMENT', 10, 1),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('should return unpaid status when no bill exists', async () => {
    mockRepo.validateUserAdmissionPath.mockResolvedValue({ id: 1 });
    mockRepo.findBillByAdmissionPathAndUser.mockResolvedValue(null);

    const result = await paymentService.getPaymentStatusByAdmissionPath('REGISTRATION_PAYMENT', 10, 1);

    expect(result.status).toBe('UNPAID');
    expect(result.payment).toBeNull();
  });

  it('should return payment details when bill exists with payments', async () => {
    mockRepo.validateUserAdmissionPath.mockResolvedValue({ id: 1 });
    mockRepo.findBillByAdmissionPathAndUser.mockResolvedValue({
      ...mockBill,
      status: 'pending_verification',
      payments: [{ id: 9, paymentDate: new Date('2025-01-01'), paymentProofFileId: 42 }],
    });

    const result = await paymentService.getPaymentStatusByAdmissionPath('REGISTRATION_PAYMENT', 10, 1);

    expect(result.status).toBe('pending_verification');
    expect(result.payment).not.toBeNull();
    expect(result.payment!.id).toBe(9);
  });
});
