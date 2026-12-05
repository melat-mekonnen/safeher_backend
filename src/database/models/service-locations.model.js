import { DataTypes, Model } from 'sequelize';

export class ServiceLocations extends Model {}

export function initServiceLocations(sequelize) {
  ServiceLocations.init({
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
  location_name: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  region: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  zone: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  woreda: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  city: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  address: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  latitude: {
    
    type: DataTypes.DECIMAL(10, 7),
    allowNull: true,
  },
  longitude: {
    
    type: DataTypes.DECIMAL(10, 7),
    allowNull: true,
  },
  last_confirmed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ServiceLocations',
    tableName: 'service_locations',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ServiceLocations;
}
