import { DataTypes, Model } from 'sequelize';

export class ScenarioSteps extends Model {}

export function initScenarioSteps(sequelize) {
  ScenarioSteps.init({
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
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  step_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "question",
  },
  is_terminal: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  }, {
    sequelize,
    modelName: 'ScenarioSteps',
    tableName: 'scenario_steps',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["scenario_id","sequence_no"],"unique":true}],
  });

  return ScenarioSteps;
}
