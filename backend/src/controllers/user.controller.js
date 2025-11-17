const { User, UserPreference, Place, UserBookmark } = require('../models');
const logger = require('../config/logger');

// @desc    Get user profile
// @route   GET /api/v1/users/profile
// @access  Private
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [
        {
          model: UserPreference,
          as: 'preferences',
        },
      ],
      attributes: { exclude: ['password'] },
    });

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching profile',
      error: error.message,
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/v1/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, age, phoneNumber, profilePicture } = req.body;

    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (age) user.age = age;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (profilePicture) user.profilePicture = profilePicture;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user.getPublicProfile(),
    });
  } catch (error) {
    logger.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message,
    });
  }
};

// @desc    Get user preferences
// @route   GET /api/v1/users/preferences
// @access  Private
exports.getPreferences = async (req, res) => {
  try {
    const preferences = await UserPreference.findOne({
      where: { userId: req.user.id },
    });

    if (!preferences) {
      return res.status(404).json({
        success: false,
        message: 'Preferences not found',
      });
    }

    res.status(200).json({
      success: true,
      data: preferences,
    });
  } catch (error) {
    logger.error('Get preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching preferences',
      error: error.message,
    });
  }
};

// @desc    Update user preferences
// @route   PUT /api/v1/users/preferences
// @access  Private
exports.updatePreferences = async (req, res) => {
  try {
    const preferences = await UserPreference.findOne({
      where: { userId: req.user.id },
    });

    if (!preferences) {
      return res.status(404).json({
        success: false,
        message: 'Preferences not found',
      });
    }

    // Update preferences
    const allowedFields = [
      'personality',
      'budget',
      'interests',
      'dietaryPreferences',
      'favoriteAmbiance',
      'walkingDistanceKm',
      'transportationModes',
      'preferredActivities',
      'cuisinePreferences',
      'enableDailyBriefing',
      'dailyBriefingTime',
      'enablePushNotifications',
      'enableEmailNotifications',
      'shareLocationWithFriends',
      'showInSearchResults',
      'allowFriendRequests',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        preferences[field] = req.body[field];
      }
    });

    await preferences.save();

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully',
      data: preferences,
    });
  } catch (error) {
    logger.error('Update preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating preferences',
      error: error.message,
    });
  }
};

// @desc    Get user bookmarked places
// @route   GET /api/v1/users/bookmarks
// @access  Private
exports.getBookmarks = async (req, res) => {
  try {
    const bookmarks = await UserBookmark.findAll({
      where: { userId: req.user.id },
      include: [
        {
          model: Place,
          as: 'place',
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: bookmarks,
    });
  } catch (error) {
    logger.error('Get bookmarks error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookmarks',
      error: error.message,
    });
  }
};

// @desc    Bookmark a place
// @route   POST /api/v1/users/bookmarks/:placeId
// @access  Private
exports.addBookmark = async (req, res) => {
  try {
    const { placeId } = req.params;
    const { notes } = req.body;

    // Check if place exists
    const place = await Place.findByPk(placeId);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found',
      });
    }

    // Check if already bookmarked
    const existing = await UserBookmark.findOne({
      where: {
        userId: req.user.id,
        placeId,
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Place already bookmarked',
      });
    }

    // Create bookmark
    const bookmark = await UserBookmark.create({
      userId: req.user.id,
      placeId,
      notes,
    });

    // Update place bookmark count
    place.bookmarkCount += 1;
    await place.save();

    res.status(201).json({
      success: true,
      message: 'Place bookmarked successfully',
      data: bookmark,
    });
  } catch (error) {
    logger.error('Add bookmark error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding bookmark',
      error: error.message,
    });
  }
};

// @desc    Remove bookmark
// @route   DELETE /api/v1/users/bookmarks/:placeId
// @access  Private
exports.removeBookmark = async (req, res) => {
  try {
    const { placeId } = req.params;

    const bookmark = await UserBookmark.findOne({
      where: {
        userId: req.user.id,
        placeId,
      },
    });

    if (!bookmark) {
      return res.status(404).json({
        success: false,
        message: 'Bookmark not found',
      });
    }

    await bookmark.destroy();

    // Update place bookmark count
    const place = await Place.findByPk(placeId);
    if (place && place.bookmarkCount > 0) {
      place.bookmarkCount -= 1;
      await place.save();
    }

    res.status(200).json({
      success: true,
      message: 'Bookmark removed successfully',
    });
  } catch (error) {
    logger.error('Remove bookmark error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing bookmark',
      error: error.message,
    });
  }
};
