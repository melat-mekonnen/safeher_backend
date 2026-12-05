import { DataTypes, Model } from 'sequelize';

export class ServiceCategories extends Model {}

export function initServiceCategories(sequelize) {
  ServiceCategories.init({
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
  }, {
    sequelize,
    modelName: 'ServiceCategories',
    tableName: 'service_categories',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ServiceCategories;
}
