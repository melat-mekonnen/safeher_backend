import { DataTypes, Model } from 'sequelize';

export class ScenarioAttempts extends Model {}

export function initScenarioAttempts(sequelize) {
  ScenarioAttempts.init({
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
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  attempt_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "in_progress",
  },
  score: {
    
    type: DataTypes.DECIMAL(7, 2),
    allowNull: true,
  },
  started_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  completed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ScenarioAttempts',
    tableName: 'scenario_attempts',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ScenarioAttempts;
}
