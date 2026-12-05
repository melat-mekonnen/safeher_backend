import { DataTypes, Model } from 'sequelize';

export class ChallengeContributions extends Model {}

export function initChallengeContributions(sequelize) {
  ChallengeContributions.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  room_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  task_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  contribution_text: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ChallengeContributions',
    tableName: 'challenge_contributions',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ChallengeContributions;
}
