import { DataTypes, Model } from 'sequelize';

export class CommunityComments extends Model {}

export function initCommunityComments(sequelize) {
  CommunityComments.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  post_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  parent_comment_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  alias_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  content: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  comment_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'CommunityComments',
    tableName: 'community_comments',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return CommunityComments;
}
