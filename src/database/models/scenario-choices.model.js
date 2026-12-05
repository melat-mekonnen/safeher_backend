import { DataTypes, Model } from 'sequelize';

export class ScenarioChoices extends Model {}

export function initScenarioChoices(sequelize) {
  ScenarioChoices.init({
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
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  next_step_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  score_delta: {
    
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
    defaultValue: 0,
  },
  is_recommended: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  }, {
    sequelize,
    modelName: 'ScenarioChoices',
    tableName: 'scenario_choices',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["step_id","sequence_no"],"unique":true}],
  });

  return ScenarioChoices;
}
