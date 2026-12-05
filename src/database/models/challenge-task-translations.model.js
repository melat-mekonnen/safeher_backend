import { DataTypes, Model } from 'sequelize';

export class ChallengeTaskTranslations extends Model {}

export function initChallengeTaskTranslations(sequelize) {
  ChallengeTaskTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  task_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  prompt: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  guidance: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ChallengeTaskTranslations',
    tableName: 'challenge_task_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["task_id","language_id"],"unique":true}],
  });

  return ChallengeTaskTranslations;
}
