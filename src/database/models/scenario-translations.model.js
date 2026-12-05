import { DataTypes, Model } from 'sequelize';

export class ScenarioTranslations extends Model {}

export function initScenarioTranslations(sequelize) {
  ScenarioTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  scenario_id: {
    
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
  opening_context: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  learning_objective: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ScenarioTranslations',
    tableName: 'scenario_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["scenario_id","language_id"],"unique":true}],
  });

  return ScenarioTranslations;
}
