import { DataTypes, Model } from 'sequelize';

export class UserAchievementAwards extends Model {}

export function initUserAchievementAwards(sequelize) {
  UserAchievementAwards.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  achievement_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  awarded_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  source_room_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'UserAchievementAwards',
    tableName: 'user_achievement_awards',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["user_id","achievement_id","source_room_id"],"unique":true}],
  });

  return UserAchievementAwards;
}
