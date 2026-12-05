import { DataTypes, Model } from 'sequelize';

export class AiConversations extends Model {}

export function initAiConversations(sequelize) {
  AiConversations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  guest_session_id: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  expires_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'AiConversations',
    tableName: 'ai_conversations',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return AiConversations;
}
