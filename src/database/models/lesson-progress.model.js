import { DataTypes, Model } from 'sequelize';

export class LessonProgress extends Model {}

export function initLessonProgress(sequelize) {
  LessonProgress.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  lesson_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  progress_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "not_started",
  },
  last_position_seconds: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0,
  },
  started_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  completed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'LessonProgress',
    tableName: 'lesson_progress',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["user_id","lesson_id"],"unique":true}],
  });

  return LessonProgress;
}
