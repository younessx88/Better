const User = require('./User');
const UserPreference = require('./UserPreference');
const Place = require('./Place');
const Review = require('./Review');
const List = require('./List');

// User <-> UserPreference (One-to-One)
User.hasOne(UserPreference, {
  foreignKey: 'userId',
  as: 'preferences',
  onDelete: 'CASCADE',
});
UserPreference.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// User <-> Review (One-to-Many)
User.hasMany(Review, {
  foreignKey: 'userId',
  as: 'reviews',
  onDelete: 'CASCADE',
});
Review.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// Place <-> Review (One-to-Many)
Place.hasMany(Review, {
  foreignKey: 'placeId',
  as: 'reviews',
  onDelete: 'CASCADE',
});
Review.belongsTo(Place, {
  foreignKey: 'placeId',
  as: 'place',
});

// User <-> List (One-to-Many)
User.hasMany(List, {
  foreignKey: 'userId',
  as: 'lists',
  onDelete: 'CASCADE',
});
List.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// User <-> Place Bookmarks (Many-to-Many)
// This will be handled through a junction table
const UserBookmark = require('../models/UserBookmark');
User.belongsToMany(Place, {
  through: UserBookmark,
  foreignKey: 'userId',
  otherKey: 'placeId',
  as: 'bookmarkedPlaces',
});
Place.belongsToMany(User, {
  through: UserBookmark,
  foreignKey: 'placeId',
  otherKey: 'userId',
  as: 'bookmarkedBy',
});

module.exports = {
  User,
  UserPreference,
  Place,
  Review,
  List,
};
