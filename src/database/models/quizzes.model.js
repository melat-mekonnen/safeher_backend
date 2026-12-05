import { DataTypes, Model } from 'sequelize';

export class Quizzes extends Model {}

export function initQuizzes(sequelize) {
  Quizzes.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  lesson_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  passing_score: {
    
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 70.00,
  },
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Quizzes',
    tableName: 'quizzes',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Quizzes;
}
