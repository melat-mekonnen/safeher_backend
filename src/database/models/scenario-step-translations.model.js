import { DataTypes, Model } from 'sequelize';

export class ScenarioStepTranslations extends Model {}

export function initScenarioStepTranslations(sequelize) {
  ScenarioStepTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  step_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  prompt_text: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  explanation_text: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ScenarioStepTranslations',
    tableName: 'scenario_step_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["step_id","language_id"],"unique":true}],
  });

  return ScenarioStepTranslations;
}
