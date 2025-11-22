const { User, Review, Place } = require('../models');
const Friendship = require('../models/Friendship');
const Activity = require('../models/Activity');
const logger = require('../config/logger');
const { Op } = require('sequelize');

// @desc    Get user's friends
// @route   GET /api/v1/social/friends
// @access  Private
exports.getFriends = async (req, res) => {
  try {
    const { status = 'accepted' } = req.query;

    const friendships = await Friendship.findAll({
      where: {
        [Op.or]: [
          { userId: req.user.id },
          { friendId: req.user.id },
        ],
        status,
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'profilePicture', 'email'],
        },
        {
          model: User,
          as: 'friend',
          attributes: ['id', 'firstName', 'lastName', 'profilePicture', 'email'],
        },
      ],
    });

    // Extract friend data (not the current user)
    const friends = friendships.map((friendship) => {
      const isFriend = friendship.friendId === req.user.id;
      const friendData = isFriend ? friendship.user : friendship.friend;

      return {
        ...friendData.toJSON(),
        friendshipId: friendship.id,
        friendsSince: friendship.acceptedAt,
        status: friendship.status,
      };
    });

    res.status(200).json({
      success: true,
      data: friends,
    });
  } catch (error) {
    logger.error('Get friends error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching friends',
      error: error.message,
    });
  }
};

// @desc    Send friend request
// @route   POST /api/v1/social/friends/:userId
// @access  Private
exports.sendFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    // Can't friend yourself
    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot send a friend request to yourself',
      });
    }

    // Check if target user exists
    const targetUser = await User.findByPk(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check user preferences
    const { UserPreference } = require('../models');
    const targetPreferences = await UserPreference.findOne({
      where: { userId },
    });

    if (targetPreferences && !targetPreferences.allowFriendRequests) {
      return res.status(403).json({
        success: false,
        message: 'This user is not accepting friend requests',
      });
    }

    // Check if friendship already exists
    const existingFriendship = await Friendship.findOne({
      where: {
        [Op.or]: [
          { userId: req.user.id, friendId: userId },
          { userId, friendId: req.user.id },
        ],
      },
    });

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        return res.status(400).json({
          success: false,
          message: 'You are already friends with this user',
        });
      } else if (existingFriendship.status === 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Friend request already sent',
        });
      } else if (existingFriendship.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'Cannot send friend request',
        });
      }
    }

    // Create friend request
    const friendship = await Friendship.create({
      userId: req.user.id,
      friendId: userId,
      initiatedBy: req.user.id,
      status: 'pending',
    });

    // Create activity
    await Activity.create({
      userId: req.user.id,
      type: 'friend_added',
      metadata: {
        friendId: userId,
        status: 'pending',
      },
      isPublic: false,
    });

    res.status(201).json({
      success: true,
      message: 'Friend request sent successfully',
      data: friendship,
    });
  } catch (error) {
    logger.error('Send friend request error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending friend request',
      error: error.message,
    });
  }
};

// @desc    Accept friend request
// @route   PUT /api/v1/social/friends/:userId/accept
// @access  Private
exports.acceptFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    // Find pending friend request
    const friendship = await Friendship.findOne({
      where: {
        userId,
        friendId: req.user.id,
        status: 'pending',
      },
    });

    if (!friendship) {
      return res.status(404).json({
        success: false,
        message: 'Friend request not found',
      });
    }

    // Accept the request
    friendship.status = 'accepted';
    friendship.acceptedAt = new Date();
    await friendship.save();

    // Create activity
    await Activity.create({
      userId: req.user.id,
      type: 'friend_added',
      metadata: {
        friendId: userId,
        status: 'accepted',
      },
      isPublic: false,
    });

    res.status(200).json({
      success: true,
      message: 'Friend request accepted',
      data: friendship,
    });
  } catch (error) {
    logger.error('Accept friend request error:', error);
    res.status(500).json({
      success: false,
      message: 'Error accepting friend request',
      error: error.message,
    });
  }
};

// @desc    Remove friend
// @route   DELETE /api/v1/social/friends/:userId
// @access  Private
exports.removeFriend = async (req, res) => {
  try {
    const { userId } = req.params;

    const friendship = await Friendship.findOne({
      where: {
        [Op.or]: [
          { userId: req.user.id, friendId: userId },
          { userId, friendId: req.user.id },
        ],
      },
    });

    if (!friendship) {
      return res.status(404).json({
        success: false,
        message: 'Friendship not found',
      });
    }

    await friendship.destroy();

    res.status(200).json({
      success: true,
      message: 'Friend removed successfully',
    });
  } catch (error) {
    logger.error('Remove friend error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing friend',
      error: error.message,
    });
  }
};

// @desc    Get friends' activity feed
// @route   GET /api/v1/social/feed
// @access  Private
exports.getActivityFeed = async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;

    // Get friend IDs
    const friendships = await Friendship.findAll({
      where: {
        [Op.or]: [
          { userId: req.user.id },
          { friendId: req.user.id },
        ],
        status: 'accepted',
      },
      attributes: ['userId', 'friendId'],
    });

    const friendIds = friendships.map((f) =>
      f.userId === req.user.id ? f.friendId : f.userId
    );

    if (friendIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        message: 'No friends yet. Add friends to see their activity!',
      });
    }

    // Get activities from friends
    const activities = await Activity.findAll({
      where: {
        userId: friendIds,
        isPublic: true,
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'profilePicture'],
        },
        {
          model: Place,
          as: 'place',
          required: false,
        },
        {
          model: Review,
          as: 'review',
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error) {
    logger.error('Get activity feed error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching activity feed',
      error: error.message,
    });
  }
};

// @desc    Get friends' opinions on a place
// @route   GET /api/v1/social/friends/recommendations/:placeId
// @access  Private
exports.getFriendsRecommendations = async (req, res) => {
  try {
    const { placeId } = req.params;

    // Get friend IDs
    const friendships = await Friendship.findAll({
      where: {
        [Op.or]: [
          { userId: req.user.id },
          { friendId: req.user.id },
        ],
        status: 'accepted',
      },
    });

    const friendIds = friendships.map((f) =>
      f.userId === req.user.id ? f.friendId : f.userId
    );

    if (friendIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        message: 'No friends yet',
      });
    }

    // Get friends' reviews for this place
    const friendReviews = await Review.findAll({
      where: {
        placeId,
        userId: friendIds,
        isActive: true,
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'profilePicture'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    // Get friends' activities at this place
    const friendActivities = await Activity.findAll({
      where: {
        placeId,
        userId: friendIds,
        type: ['check_in', 'bookmark'],
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'profilePicture'],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    res.status(200).json({
      success: true,
      data: {
        reviews: friendReviews,
        activities: friendActivities,
        friendsWhoLikeThis: friendReviews.filter((r) => r.rating >= 4).length,
        totalFriendReviews: friendReviews.length,
      },
    });
  } catch (error) {
    logger.error('Get friends recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching friends recommendations',
      error: error.message,
    });
  }
};

// @desc    Search users
// @route   GET /api/v1/social/search
// @access  Private
exports.searchUsers = async (req, res) => {
  try {
    const { query, limit = 20 } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters',
      });
    }

    const users = await User.findAll({
      where: {
        [Op.and]: [
          {
            [Op.or]: [
              { firstName: { [Op.iLike]: `%${query}%` } },
              { lastName: { [Op.iLike]: `%${query}%` } },
              { email: { [Op.iLike]: `%${query}%` } },
            ],
          },
          { id: { [Op.ne]: req.user.id } }, // Exclude current user
          { isActive: true },
        ],
      },
      attributes: ['id', 'firstName', 'lastName', 'profilePicture', 'email'],
      limit: parseInt(limit),
    });

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    logger.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching users',
      error: error.message,
    });
  }
};
