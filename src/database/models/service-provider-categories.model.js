import { DataTypes, Model } from 'sequelize';

export class ServiceProviderCategories extends Model {}

export function initServiceProviderCategories(sequelize) {
  ServiceProviderCategories.init({
  provider_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  category_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ServiceProviderCategories',
    tableName: 'service_provider_categories',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ServiceProviderCategories;
}
