import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import userProfileService from '../services/userProfileService.js';

// ---------------------------------------------------------------------------
// GET /user/profile
// Returns current user's profile (email, phone, profile picture, etc.)
// ---------------------------------------------------------------------------
const getUserProfile = asyncHandler(async (req: any, res: Response) => {
  const profile = await userProfileService.getProfile(req.user.id);

  return res.status(200).json({
    success: true,
    data: profile,
  });
});

// ---------------------------------------------------------------------------
// PUT /user/phone
// Body: { "phoneNumber": "+628xxxxxxxxxx" }
// ---------------------------------------------------------------------------
const updatePhoneNumber = asyncHandler(async (req: any, res: Response) => {
  const { phoneNumber } = req.body;

  if (!phoneNumber || typeof phoneNumber !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'phoneNumber is required',
    });
  }

  const result = await userProfileService.updatePhoneNumber(
    req.user.id,
    phoneNumber,
  );

  return res.status(200).json({
    success: true,
    message: 'Phone number updated successfully',
    data: result,
  });
});

// ---------------------------------------------------------------------------
// POST /user/profile-picture
// Multipart form: profilePicture (file)
// ---------------------------------------------------------------------------
const uploadProfilePicture = asyncHandler(async (req: any, res: Response) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded. Send a file in the "profilePicture" field.',
    });
  }

  const result = await userProfileService.updateProfilePicture(
    req.user.id,
    req.file.path,
  );

  return res.status(200).json({
    success: true,
    message: 'Profile picture uploaded successfully',
    data: {
      profilePicture: result.profilePicture,
      filename: req.file.filename,
    },
  });
});

// ---------------------------------------------------------------------------
// GET /user/profile-picture
// ---------------------------------------------------------------------------
const getProfilePicture = asyncHandler(async (req: any, res: Response) => {
  const result = await userProfileService.getProfilePicture(req.user.id);

  return res.status(200).json({
    success: true,
    data: result,
  });
});

// ---------------------------------------------------------------------------
// DELETE /user/profile-picture
// ---------------------------------------------------------------------------
const deleteProfilePicture = asyncHandler(async (req: any, res: Response) => {
  const result = await userProfileService.deleteProfilePicture(req.user.id);

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

export {
  getUserProfile,
  updatePhoneNumber,
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
};
