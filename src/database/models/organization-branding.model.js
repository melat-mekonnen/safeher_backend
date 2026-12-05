import { DataTypes, Model } from 'sequelize';

export class OrganizationBranding extends Model {}

export function initOrganizationBranding(sequelize) {
  OrganizationBranding.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  organization_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  logo_file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  primary_color: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  secondary_color: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  custom_domain: {
    
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  updated_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'OrganizationBranding',
    tableName: 'organization_branding',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OrganizationBranding;
}
