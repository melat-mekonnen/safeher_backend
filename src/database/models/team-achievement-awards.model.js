import { DataTypes, Model } from 'sequelize';

export class TeamAchievementAwards extends Model {}

export function initTeamAchievementAwards(sequelize) {
  TeamAchievementAwards.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  room_id: {
    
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
  }, {
    sequelize,
    modelName: 'TeamAchievementAwards',
    tableName: 'team_achievement_awards',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["room_id","achievement_id"],"unique":true}],
  });

  return TeamAchievementAwards;
}
