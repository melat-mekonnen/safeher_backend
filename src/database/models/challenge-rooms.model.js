import { DataTypes, Model } from 'sequelize';

export class ChallengeRooms extends Model {}

export function initChallengeRooms(sequelize) {
  ChallengeRooms.init({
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
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  room_code: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  matching_mode: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  room_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "waiting",
  },
  max_members: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  started_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  completed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ChallengeRooms',
    tableName: 'challenge_rooms',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ChallengeRooms;
}
