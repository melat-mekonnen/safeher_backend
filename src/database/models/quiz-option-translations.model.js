import { DataTypes, Model } from 'sequelize';

export class QuizOptionTranslations extends Model {}

export function initQuizOptionTranslations(sequelize) {
  QuizOptionTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  option_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  option_text: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'QuizOptionTranslations',
    tableName: 'quiz_option_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["option_id","language_id"],"unique":true}],
  });

  return QuizOptionTranslations;
}
