import { DataTypes, Model } from 'sequelize';

export class QuizAttemptAnswers extends Model {}

export function initQuizAttemptAnswers(sequelize) {
  QuizAttemptAnswers.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  attempt_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  question_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  selected_option_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  answer_text: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  answered_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'QuizAttemptAnswers',
    tableName: 'quiz_attempt_answers',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["attempt_id","question_id"],"unique":true}],
  });

  return QuizAttemptAnswers;
}
