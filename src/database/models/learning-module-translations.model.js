import { DataTypes, Model } from 'sequelize';

export class LearningModuleTranslations extends Model {}

export function initLearningModuleTranslations(sequelize) {
  LearningModuleTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  module_id: {
    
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
  summary: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'LearningModuleTranslations',
    tableName: 'learning_module_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["module_id","language_id"],"unique":true}],
  });

  return LearningModuleTranslations;
}
