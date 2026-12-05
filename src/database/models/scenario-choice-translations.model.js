import { DataTypes, Model } from 'sequelize';

export class ScenarioChoiceTranslations extends Model {}

export function initScenarioChoiceTranslations(sequelize) {
  ScenarioChoiceTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  choice_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  choice_text: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  feedback_text: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ScenarioChoiceTranslations',
    tableName: 'scenario_choice_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["choice_id","language_id"],"unique":true}],
  });

  return ScenarioChoiceTranslations;
}
