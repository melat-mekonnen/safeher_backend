import { DataTypes, Model } from 'sequelize';

export class QuizQuestionTranslations extends Model {}

export function initQuizQuestionTranslations(sequelize) {
  QuizQuestionTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  question_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  question_text: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  explanation: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'QuizQuestionTranslations',
    tableName: 'quiz_question_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["question_id","language_id"],"unique":true}],
  });

  return QuizQuestionTranslations;
}
