import { DataTypes, Model } from 'sequelize';

export class CommunityPosts extends Model {}

export function initCommunityPosts(sequelize) {
  CommunityPosts.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  topic_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  alias_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  content: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  post_status: {
    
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
    modelName: 'CommunityPosts',
    tableName: 'community_posts',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return CommunityPosts;
}
