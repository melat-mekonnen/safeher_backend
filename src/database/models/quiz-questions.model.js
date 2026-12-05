import { DataTypes, Model } from 'sequelize';

export class QuizQuestions extends Model {}

export function initQuizQuestions(sequelize) {
  QuizQuestions.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  quiz_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  question_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "multiple_choice",
  },
  points: {
    
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
    defaultValue: 1.00,
  },
  }, {
    sequelize,
    modelName: 'QuizQuestions',
    tableName: 'quiz_questions',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["quiz_id","sequence_no"],"unique":true}],
  });

  return QuizQuestions;
}
