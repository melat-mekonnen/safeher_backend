import { DataTypes, Model } from 'sequelize';

export class KnowledgeSources extends Model {}

export function initKnowledgeSources(sequelize) {
  KnowledgeSources.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  source_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  source_url: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  verification_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
  },
  added_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  reviewed_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  reviewed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'KnowledgeSources',
    tableName: 'knowledge_sources',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return KnowledgeSources;
}
