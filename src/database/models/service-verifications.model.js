import { DataTypes, Model } from 'sequelize';

export class ServiceVerifications extends Model {}

export function initServiceVerifications(sequelize) {
  ServiceVerifications.init({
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
  reviewer_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  verification_result: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  notes: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  reviewed_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ServiceVerifications',
    tableName: 'service_verifications',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ServiceVerifications;
}
