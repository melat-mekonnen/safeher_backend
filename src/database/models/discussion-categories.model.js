import { DataTypes, Model } from 'sequelize';

export class DiscussionCategories extends Model {}

export function initDiscussionCategories(sequelize) {
  DiscussionCategories.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  code: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  is_active: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  }, {
    sequelize,
    modelName: 'DiscussionCategories',
    tableName: 'discussion_categories',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return DiscussionCategories;
}
