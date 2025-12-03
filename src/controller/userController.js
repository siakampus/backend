import personalDataService from '../services/personalDataService.js';
import prisma from '../utils/prisma.js';
import path from 'path';
import fs from 'fs';

/**
 * Get user profile information
 */
async function getUserProfile(req, res) {
  try {
    const userId = req.user.id;

    // Get user basic info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User profile not found',
      });
    }

    // Get contact data (including phone number) - may be null for new users
    let contactData = null;
    let personalData = null;

    try {
      contactData = await personalDataService.fetchContactData(userId);
      personalData = await personalDataService.fetchPersonalData(userId);
    } catch (error) {
      // Registration data might not exist yet for new users
      console.log('Registration data not found for user:', userId);
    } // Check if user has a profile picture
    const profilePicture = await prisma.fileMetadata.findFirst({
      where: {
        uploadedBy: userId,
        documentType: 'profile_picture',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.status(200).json({
      message: 'Profile retrieved successfully',
      user: {
        ...user,
        phoneNumber: contactData?.phoneNumber || null,
        fullName: personalData?.fullName || null,
        profilePicture: profilePicture
          ? {
              id: profilePicture.id,
              filename: profilePicture.filename,
              originalName: profilePicture.originalName,
              path: profilePicture.path,
              uploadedAt: profilePicture.createdAt,
            }
          : null,
      },
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve user profile',
    });
  }
}

/**
 * Update user phone number
 */
async function updatePhoneNumber(req, res) {
  try {
    const userId = req.user.id;
    const { phoneNumber } = req.body;

    // Validate phone number format (basic validation)
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      return res.status(400).json({
        error: 'Invalid phone number',
        message: 'Phone number is required and must be a string',
      });
    }

    // Basic phone number format validation
    const phoneRegex = /^[+]?[0-9\s\-\(\)]{10,15}$/;
    if (!phoneRegex.test(phoneNumber.replace(/\s+/g, ''))) {
      return res.status(400).json({
        error: 'Invalid phone number format',
        message:
          'Phone number must be between 10-15 digits and can include +, spaces, hyphens, and parentheses',
      });
    }

    // Update phone number using personalDataService
    const updatedContactData = await personalDataService.updateContactData(
      userId,
      {
        phoneNumber: phoneNumber.trim(),
      }
    );

    res.status(200).json({
      message: 'Phone number updated successfully',
      phoneNumber: updatedContactData.phoneNumber,
    });
  } catch (error) {
    console.error('Update phone number error:', error);

    if (error.message.includes('locked')) {
      return res.status(403).json({
        error: 'Data locked',
        message: 'Your profile data is locked and cannot be modified',
      });
    }

    if (error.message.includes('not found')) {
      return res.status(404).json({
        error: 'User data not found',
        message: 'Registration data not found for this user',
      });
    }

    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update phone number',
    });
  }
}

/**
 * Upload or update profile picture
 */
async function uploadProfilePicture(req, res) {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please select a profile picture to upload',
      });
    }

    const file = req.file;

    // Validate file type for profile pictures (only images)
    const allowedMimetypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedMimetypes.includes(file.mimetype)) {
      // Remove the uploaded file if it's not valid
      fs.unlink(file.path, (err) => {
        if (err) console.error('Error deleting invalid file:', err);
      });

      return res.status(400).json({
        error: 'Invalid file type',
        message: 'Profile picture must be JPEG, JPG, or PNG format',
      });
    }

    // Validate file size (max 5MB for profile pictures)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      // Remove the uploaded file if it's too large
      fs.unlink(file.path, (err) => {
        if (err) console.error('Error deleting oversized file:', err);
      });

      return res.status(400).json({
        error: 'File too large',
        message: 'Profile picture must be less than 5MB',
      });
    }

    // Check if user already has a profile picture and remove it
    const existingProfilePicture = await prisma.fileMetadata.findFirst({
      where: {
        uploadedBy: userId,
        documentType: 'profile_picture',
      },
    });

    if (existingProfilePicture) {
      // Remove old file from filesystem
      try {
        if (fs.existsSync(existingProfilePicture.path)) {
          fs.unlinkSync(existingProfilePicture.path);
        }
      } catch (err) {
        console.error('Error removing old profile picture:', err);
      }

      // Delete old record from database
      await prisma.fileMetadata.delete({
        where: { id: existingProfilePicture.id },
      });
    }

    // Save new profile picture metadata
    const profilePictureMetadata = await prisma.fileMetadata.create({
      data: {
        originalName: file.originalname,
        filename: file.filename,
        mimetype: file.mimetype,
        size: file.size,
        path: file.path,
        uploadedBy: userId,
        documentType: 'profile_picture',
        description: 'User profile picture',
      },
    });

    res.status(200).json({
      message: 'Profile picture uploaded successfully',
      profilePicture: {
        id: profilePictureMetadata.id,
        filename: profilePictureMetadata.filename,
        originalName: profilePictureMetadata.originalName,
        path: profilePictureMetadata.path,
        size: profilePictureMetadata.size,
        uploadedAt: profilePictureMetadata.createdAt,
      },
    });
  } catch (error) {
    // Remove the uploaded file in case of error
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file after error:', err);
      });
    }

    console.error('Upload profile picture error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to upload profile picture',
    });
  }
}

/**
 * Delete profile picture
 */
async function deleteProfilePicture(req, res) {
  try {
    const userId = req.user.id;

    const profilePicture = await prisma.fileMetadata.findFirst({
      where: {
        uploadedBy: userId,
        documentType: 'profile_picture',
      },
    });

    if (!profilePicture) {
      return res.status(404).json({
        error: 'Profile picture not found',
        message: 'No profile picture found to delete',
      });
    }

    // Remove file from filesystem
    try {
      if (fs.existsSync(profilePicture.path)) {
        fs.unlinkSync(profilePicture.path);
      }
    } catch (err) {
      console.error('Error removing profile picture file:', err);
    }

    // Delete record from database
    await prisma.fileMetadata.delete({
      where: { id: profilePicture.id },
    });

    res.status(200).json({
      message: 'Profile picture deleted successfully',
    });
  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete profile picture',
    });
  }
}

/**
 * Get profile picture
 */
async function getProfilePicture(req, res) {
  try {
    const userId = req.user.id;

    const profilePicture = await prisma.fileMetadata.findFirst({
      where: {
        uploadedBy: userId,
        documentType: 'profile_picture',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!profilePicture) {
      return res.status(404).json({
        error: 'Profile picture not found',
        message: 'No profile picture found for this user',
      });
    }

    // Check if file exists
    if (!fs.existsSync(profilePicture.path)) {
      return res.status(404).json({
        error: 'File not found',
        message: 'Profile picture file not found on server',
      });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', profilePicture.mimetype);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${profilePicture.originalName}"`
    );

    // Send the file
    res.sendFile(path.resolve(profilePicture.path));
  } catch (error) {
    console.error('Get profile picture error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve profile picture',
    });
  }
}

// Export individual functions
export {
  getUserProfile,
  updatePhoneNumber,
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
};
