import { DataTypes, Model } from 'sequelize';

export class ChallengeMatchRequests extends Model {}

export function initChallengeMatchRequests(sequelize) {
  ChallengeMatchRequests.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  request_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "waiting",
  },
  requested_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  matched_room_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  expires_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ChallengeMatchRequests',
    tableName: 'challenge_match_requests',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ChallengeMatchRequests;
}
