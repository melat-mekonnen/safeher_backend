import { DataTypes, Model } from 'sequelize';

export class LessonTranslations extends Model {}

export function initLessonTranslations(sequelize) {
  LessonTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  lesson_id: {
    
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
  learning_objective: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  body: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  summary: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'LessonTranslations',
    tableName: 'lesson_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["lesson_id","language_id"],"unique":true}],
  });

  return LessonTranslations;
}
