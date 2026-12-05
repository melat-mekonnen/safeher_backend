import { DataTypes, Model } from 'sequelize';

export class ServiceProviders extends Model {}

export function initServiceProviders(sequelize) {
  ServiceProviders.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  organization_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  verification_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "unverified",
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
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
    modelName: 'ServiceProviders',
    tableName: 'service_providers',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ServiceProviders;
}
