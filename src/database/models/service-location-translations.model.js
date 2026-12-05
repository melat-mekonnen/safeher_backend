import { DataTypes, Model } from 'sequelize';

export class ServiceLocationTranslations extends Model {}

export function initServiceLocationTranslations(sequelize) {
  ServiceLocationTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  location_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  access_information: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  service_notes: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ServiceLocationTranslations',
    tableName: 'service_location_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["location_id","language_id"],"unique":true}],
  });

  return ServiceLocationTranslations;
}
