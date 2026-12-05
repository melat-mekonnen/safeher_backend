import { DataTypes, Model } from 'sequelize';

export class RevenueCategories extends Model {}

export function initRevenueCategories(sequelize) {
  RevenueCategories.init({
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
  name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'RevenueCategories',
    tableName: 'revenue_categories',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return RevenueCategories;
}
