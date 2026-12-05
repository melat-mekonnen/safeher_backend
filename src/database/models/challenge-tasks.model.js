import { DataTypes, Model } from 'sequelize';

export class ChallengeTasks extends Model {}

export function initChallengeTasks(sequelize) {
  ChallengeTasks.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  template_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  task_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  response_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  max_points: {
    
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
    defaultValue: 0,
  },
  }, {
    sequelize,
    modelName: 'ChallengeTasks',
    tableName: 'challenge_tasks',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["template_id","sequence_no"],"unique":true}],
  });

  return ChallengeTasks;
}
