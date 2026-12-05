import { DataTypes, Model } from 'sequelize';

export class AiMessages extends Model {}

export function initAiMessages(sequelize) {
  AiMessages.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  conversation_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  role: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  content: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  retention_expires_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'AiMessages',
    tableName: 'ai_messages',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return AiMessages;
}
