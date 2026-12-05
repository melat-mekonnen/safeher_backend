import { DataTypes, Model } from 'sequelize';

export class ContentCategories extends Model {}

export function initContentCategories(sequelize) {
  ContentCategories.init({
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
  sort_order: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  is_active: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  }, {
    sequelize,
    modelName: 'ContentCategories',
    tableName: 'content_categories',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ContentCategories;
}
