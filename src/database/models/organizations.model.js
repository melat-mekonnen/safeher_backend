import { DataTypes, Model } from 'sequelize';

export class Organizations extends Model {}

export function initOrganizations(sequelize) {
  Organizations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  organization_type_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  legal_name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  display_name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  email: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  phone: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  website_url: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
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
    modelName: 'Organizations',
    tableName: 'organizations',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Organizations;
}
