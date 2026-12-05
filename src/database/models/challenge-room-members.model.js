import { DataTypes, Model } from 'sequelize';

export class ChallengeRoomMembers extends Model {}

export function initChallengeRoomMembers(sequelize) {
  ChallengeRoomMembers.init({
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
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  member_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "active",
  },
  joined_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  left_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ChallengeRoomMembers',
    tableName: 'challenge_room_members',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["room_id","user_id"],"unique":true}],
  });

  return ChallengeRoomMembers;
}
