import { DataTypes, Model } from 'sequelize';

export class AiMessageCitations extends Model {}

export function initAiMessageCitations(sequelize) {
  AiMessageCitations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  message_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  knowledge_chunk_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  excerpt: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'AiMessageCitations',
    tableName: 'ai_message_citations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["message_id","knowledge_chunk_id"],"unique":true}],
  });

  return AiMessageCitations;
}
