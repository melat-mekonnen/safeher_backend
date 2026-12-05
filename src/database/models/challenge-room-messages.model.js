import { DataTypes, Model } from 'sequelize';

export class ChallengeRoomMessages extends Model {}

export function initChallengeRoomMessages(sequelize) {
  ChallengeRoomMessages.init({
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
  sender_user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  content: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  message_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "visible",
  },
  sent_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ChallengeRoomMessages',
    tableName: 'challenge_room_messages',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ChallengeRoomMessages;
}
