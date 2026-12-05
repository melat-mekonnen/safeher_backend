import { DataTypes, Model } from 'sequelize';

export class ServiceContacts extends Model {}

export function initServiceContacts(sequelize) {
  ServiceContacts.init({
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
  contact_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  contact_value: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  is_public: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  notes: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ServiceContacts',
    tableName: 'service_contacts',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ServiceContacts;
}
