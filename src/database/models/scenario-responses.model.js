import { DataTypes, Model } from 'sequelize';

export class ScenarioResponses extends Model {}

export function initScenarioResponses(sequelize) {
  ScenarioResponses.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  attempt_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  step_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  choice_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  responded_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ScenarioResponses',
    tableName: 'scenario_responses',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["attempt_id","step_id"],"unique":true}],
  });

  return ScenarioResponses;
}
