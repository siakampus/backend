import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import prisma from '../utils/prisma.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// GET /heregistrasi/my-history
//
// Returns the authenticated student's re-registration (heregistrasi) history
// across every academic term they have a KRS for, plus their UKT/bill payment
// status.
//
// Data model note:
//   - Krs  -> academicTermId (term-linked)  => per-semester KRS status/credits
//   - Bill -> userId, name, status (NOT term-linked) with Payment[] (proofs)
//
// Because bills carry no academicTermId, a bill is associated to a term when
// its `name` contains that term's `name` (case-insensitive). Bills that match
// no term are returned separately under `unmatchedBills` so nothing is hidden.
// ---------------------------------------------------------------------------
const getMyHistory = asyncHandler(async (req: any, res: Response) => {
  // Resolve business user -> student record (same pattern as krs/course controllers)
  const student = await prisma.student.findFirst({
    where: {
      creator: { id: req.user.id },
      recordStatus: 'active',
    },
    select: { id: true },
  });

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student record not found for this user',
    });
  }

  // All KRS records for this student, newest term first, with credits/status.
  const krsRecords = await prisma.krs.findMany({
    where: { studentId: student.id },
    include: {
      academicTerm: {
        select: { id: true, name: true, startDate: true, endDate: true, isActive: true },
      },
    },
    orderBy: { academicTerm: { startDate: 'desc' } },
  });

  // All bills for this user with their latest payment proof.
  const bills = await prisma.bill.findMany({
    where: { userId: req.user.id, recordStatus: 'active' },
    include: {
      payments: {
        where: { recordStatus: 'active' },
        orderBy: { paymentDate: 'desc' },
        select: {
          id: true,
          paymentDate: true,
          paymentProofFilePath: true,
          paymentProofFileId: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const mapBill = (bill: (typeof bills)[number]) => {
    const latest = bill.payments[0] || null;
    return {
      id: bill.id,
      name: bill.name,
      status: bill.status, // UNPAID | PENDING_VERIFICATION | VERIFIED
      createdAt: bill.createdAt,
      payment: latest
        ? {
            id: latest.id,
            paymentDate: latest.paymentDate,
            fileUrl: latest.paymentProofFilePath || null,
            fileId: latest.paymentProofFileId || null,
          }
        : null,
    };
  };

  const usedBillIds = new Set<number>();

  // Build one entry per academic term (from KRS records).
  const history = krsRecords.map((krs) => {
    const termName = krs.academicTerm.name.toLowerCase();

    // Associate bills whose name references this term.
    const termBills = bills
      .filter(
        (b) =>
          !usedBillIds.has(b.id) &&
          b.name.toLowerCase().includes(termName),
      )
      .map((b) => {
        usedBillIds.add(b.id);
        return mapBill(b);
      });

    // Overall UKT status for the term: VERIFIED if any bill paid/verified,
    // else PENDING if any pending, else UNPAID.
    let paymentStatus: string = PaymentStatus.UNPAID;
    if (
      termBills.some(
        (b) => b.status === PaymentStatus.VERIFIED || b.status === 'PAID',
      )
    ) {
      paymentStatus = PaymentStatus.VERIFIED;
    } else if (
      termBills.some(
        (b) =>
          b.status === PaymentStatus.PENDING_VERIFICATION ||
          b.status === 'PENDING',
      )
    ) {
      paymentStatus = PaymentStatus.PENDING_VERIFICATION;
    }

    return {
      academicTerm: {
        id: krs.academicTerm.id,
        name: krs.academicTerm.name,
        startDate: krs.academicTerm.startDate,
        endDate: krs.academicTerm.endDate,
        isActive: krs.academicTerm.isActive,
      },
      krs: {
        id: krs.id,
        status: krs.status,
        totalCredits: krs.totalCredits,
      },
      paymentStatus,
      bills: termBills,
    };
  });

  // Bills that didn't match any term (e.g. registration/admission bills).
  const unmatchedBills = bills
    .filter((b) => !usedBillIds.has(b.id))
    .map(mapBill);

  return res.status(200).json({
    success: true,
    data: {
      history,
      unmatchedBills,
    },
  });
});

// Route bindings
router.get(
  '/my-history',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  getMyHistory,
);

export default router;
