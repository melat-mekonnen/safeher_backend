import { DataTypes, Model } from 'sequelize';

export class ChallengeCategoryTranslations extends Model {}

export function initChallengeCategoryTranslations(sequelize) {
  ChallengeCategoryTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  category_id: {
    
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
    modelName: 'ChallengeCategoryTranslations',
    tableName: 'challenge_category_translations',
    underscored: true,
    timestamps: false,
  });

  return ChallengeCategoryTranslations;
}
