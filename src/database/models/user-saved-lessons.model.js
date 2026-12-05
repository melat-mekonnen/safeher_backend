import { DataTypes, Model } from 'sequelize';

export class UserSavedLessons extends Model {}

export function initUserSavedLessons(sequelize) {
  UserSavedLessons.init({
  user_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  lesson_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  saved_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'UserSavedLessons',
    tableName: 'user_saved_lessons',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return UserSavedLessons;
}
