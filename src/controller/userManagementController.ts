import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import userManagementService from '../services/userManagementService.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// GET /admin/users
// List all users — paginated, filterable by role / recordStatus / email search
// ---------------------------------------------------------------------------
const getUsers = asyncHandler(async (req: any, res: Response) => {
  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    100,
    Math.max(1, parseInt(req.query.take as string) || 20),
  );
  const filters = {
    role: req.query.role as string | undefined,
    recordStatus: req.query.recordStatus as string | undefined,
    search: req.query.search as string | undefined,
    facultyId: req.query.facultyId as string | undefined,
    majorId: req.query.majorId as string | undefined,
    classId: req.query.classId as string | undefined,
  };

  const result = await userManagementService.getUsers(filters, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /admin/users/:id
// Get full details of a single user
// ---------------------------------------------------------------------------
const getUserById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const result = await userManagementService.getUserById(id);
  return res.status(200).json({ success: true, data: result });
});

// ---------------------------------------------------------------------------
// PATCH /admin/users/:id/role
// Change a user's role
// Body: { "role": "student" | "lecturer" | "assistant_lecturer" | "admin" | ... }
// ---------------------------------------------------------------------------
const updateUserRole = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const { role } = req.body;
  if (!role || typeof role !== 'string') {
    return res
      .status(400)
      .json({ success: false, message: 'role is required' });
  }

  const result = await userManagementService.updateUserRole(
    id,
    role,
    req.user.id,
  );
  return res.status(200).json({
    success: true,
    message: `User role updated to '${role}'`,
    data: result,
  });
});

// ---------------------------------------------------------------------------
// PATCH /admin/users/:id/status
// Activate or deactivate a user
// Body: { "recordStatus": "active" | "inactive" }
// ---------------------------------------------------------------------------
const updateUserStatus = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const { recordStatus } = req.body;
  if (!recordStatus || !['active', 'inactive'].includes(recordStatus)) {
    return res.status(400).json({
      success: false,
      message: "recordStatus must be 'active' or 'inactive'",
    });
  }

  const result = await userManagementService.updateUserStatus(
    id,
    recordStatus as 'active' | 'inactive',
    req.user.id,
  );

  return res.status(200).json({
    success: true,
    message: `User status updated to '${recordStatus}'`,
    data: result,
  });
});

// ---------------------------------------------------------------------------
// POST /admin/users/:id/reset-password
// Reset a user's password and email them the temporary one
// ---------------------------------------------------------------------------
const resetUserPassword = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const result = await userManagementService.resetUserPassword(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// DELETE /admin/users/:id
// Permanently delete a user (non-admin only). Nullifies audit FK columns
// on related records before deleting to avoid FK constraint errors.
// ---------------------------------------------------------------------------
const deleteUser = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID' });
  }

  const result = await userManagementService.deleteUser(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// POST /admin/users
// Create a new user (admin-driven). The admin provides the password for the
// new user account.
// Body: { "email": string, "name": string, "password": string, "role"?: string }
// ---------------------------------------------------------------------------
const createUser = asyncHandler(async (req: any, res: Response) => {
  const { email, name, password, role } = req.body;

  if (!email || typeof email !== 'string') {
    return res
      .status(400)
      .json({ success: false, message: 'email is required' });
  }

  if (!name || typeof name !== 'string') {
    return res
      .status(400)
      .json({ success: false, message: 'name is required' });
  }

  if (!password || typeof password !== 'string') {
    return res
      .status(400)
      .json({ success: false, message: 'password is required' });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ success: false, message: 'password must be at least 8 characters' });
  }

  const result = await userManagementService.createUser(
    { email: email.trim().toLowerCase(), name: name.trim(), password, role },
    req.user.id,
  );

  return res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: result,
  });
});

// ---------------------------------------------------------------------------
// Route bindings — all require admin
// ---------------------------------------------------------------------------
router.post('/', authenticateJWT, requireAdmin, createUser);
router.get('/', authenticateJWT, requireAdmin, getUsers);
router.get('/:id', authenticateJWT, requireAdmin, getUserById);
router.patch('/:id/role', authenticateJWT, requireAdmin, updateUserRole);
router.patch('/:id/status', authenticateJWT, requireAdmin, updateUserStatus);
router.post(
  '/:id/reset-password',
  authenticateJWT,
  requireAdmin,
  resetUserPassword,
);
router.delete('/:id', authenticateJWT, requireAdmin, deleteUser);

export default router;
