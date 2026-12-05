import { DataTypes, Model } from 'sequelize';

export class QuizQuestionOptions extends Model {}

export function initQuizQuestionOptions(sequelize) {
  QuizQuestionOptions.init({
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
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  is_correct: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  }, {
    sequelize,
    modelName: 'QuizQuestionOptions',
    tableName: 'quiz_question_options',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["question_id","sequence_no"],"unique":true}],
  });

  return QuizQuestionOptions;
}
