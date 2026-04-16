import express, { Request, Response, Router } from 'express';
import userDataService from '../services/userDataService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';

const router: Router = express.Router();

interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  [key: string]: any;
}

const getUserProfile = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const userData = await userDataService.fetchUserRegistrationData(userId);

  if (!userData) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      id: userData.id,
      email: userData.email,
      registrationData: userData.registrationData,
      createdAt: userData.createdAt,
      updatedAt: userData.updatedAt,
    },
  });
});

const updateUserProfile = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const updateData = req.body as UpdateUserData;

  const updatedUser = await userDataService.updatePersonalData(
    userId,
    updateData,
  );

  return res.status(200).json({
    success: true,
    message: 'User profile updated successfully',
    data: updatedUser,
  });
});

const deleteUserAccount = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({
      success: false,
      message: 'Password is required to delete account',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'User account deletion not implemented',
  });
});

const changePassword = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password and new password are required',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Password change not implemented',
  });
});

const updatePhoneNumber = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({
      success: false,
      message: 'Phone number is required',
    });
  }

  const updatedUser = await userDataService.updatePersonalData(userId, {
    phone,
  });

  return res.status(200).json({
    success: true,
    message: 'Phone number updated successfully',
    data: updatedUser,
  });
});

const uploadProfilePicture = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded',
    });
  }

  // File upload would be handled here
  return res.status(200).json({
    success: true,
    message: 'Profile picture uploaded successfully',
    data: {
      filename: req.file.filename,
    },
  });
});

const getProfilePicture = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const userData = await userDataService.fetchUserRegistrationData(userId);

  if (!userData) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      profilePictureUrl: userData.profilePictureUrl || null,
    },
  });
});

const deleteProfilePicture = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  // Delete profile picture from storage
  const updatedUser = await userDataService.updatePersonalData(userId, {
    profilePictureUrl: null,
  });

  return res.status(200).json({
    success: true,
    message: 'Profile picture deleted successfully',
    data: updatedUser,
  });
});

router.get('/profile', authenticateJWT, getUserProfile);

router.patch('/profile', authenticateJWT, updateUserProfile);

router.post('/change-password', authenticateJWT, changePassword);

router.delete('/account', authenticateJWT, deleteUserAccount);

export {
  getUserProfile,
  updatePhoneNumber,
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
};

export default router;
