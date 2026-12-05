import { DataTypes, Model } from 'sequelize';

export class QuizAttempts extends Model {}

export function initQuizAttempts(sequelize) {
  QuizAttempts.init({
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
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  attempt_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "in_progress",
  },
  score: {
    
    type: DataTypes.DECIMAL(6, 2),
    allowNull: true,
  },
  started_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  submitted_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'QuizAttempts',
    tableName: 'quiz_attempts',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return QuizAttempts;
}
