import { DataTypes, Model } from 'sequelize';

export class ChallengeTemplateTranslations extends Model {}

export function initChallengeTemplateTranslations(sequelize) {
  ChallengeTemplateTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  template_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  summary: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  instructions: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ChallengeTemplateTranslations',
    tableName: 'challenge_template_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["template_id","language_id"],"unique":true}],
  });

  return ChallengeTemplateTranslations;
}
