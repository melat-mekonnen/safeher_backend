import { DataTypes, Model } from 'sequelize';

export class ServiceProviderTranslations extends Model {}

export function initServiceProviderTranslations(sequelize) {
  ServiceProviderTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  provider_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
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
    modelName: 'ServiceProviderTranslations',
    tableName: 'service_provider_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["provider_id","language_id"],"unique":true}],
  });

  return ServiceProviderTranslations;
}
