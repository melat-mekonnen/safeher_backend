import { DataTypes, Model } from 'sequelize';

export class AchievementTranslations extends Model {}

export function initAchievementTranslations(sequelize) {
  AchievementTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  achievement_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'AchievementTranslations',
    tableName: 'achievement_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["achievement_id","language_id"],"unique":true}],
  });

  return AchievementTranslations;
}
