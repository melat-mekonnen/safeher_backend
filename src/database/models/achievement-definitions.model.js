import { DataTypes, Model } from 'sequelize';

export class AchievementDefinitions extends Model {}

export function initAchievementDefinitions(sequelize) {
  AchievementDefinitions.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  code: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  icon_key: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'AchievementDefinitions',
    tableName: 'achievement_definitions',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return AchievementDefinitions;
}
