import { DataTypes, Model } from 'sequelize';

export class LearningScenarios extends Model {}

export function initLearningScenarios(sequelize) {
  LearningScenarios.init({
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
  scenario_code: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'LearningScenarios',
    tableName: 'learning_scenarios',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["lesson_id","scenario_code"],"unique":true}],
  });

  return LearningScenarios;
}
