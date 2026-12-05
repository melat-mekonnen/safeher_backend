import { DataTypes, Model } from 'sequelize';

export class DiscussionTopics extends Model {}

export function initDiscussionTopics(sequelize) {
  DiscussionTopics.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  category_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "published",
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'DiscussionTopics',
    tableName: 'discussion_topics',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return DiscussionTopics;
}
