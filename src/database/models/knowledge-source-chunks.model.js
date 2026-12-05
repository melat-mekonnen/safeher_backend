import { DataTypes, Model } from 'sequelize';

export class KnowledgeSourceChunks extends Model {}

export function initKnowledgeSourceChunks(sequelize) {
  KnowledgeSourceChunks.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  source_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  chunk_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  chunk_text: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'KnowledgeSourceChunks',
    tableName: 'knowledge_source_chunks',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["source_id","chunk_no"],"unique":true}],
  });

  return KnowledgeSourceChunks;
}
