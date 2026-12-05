import { DataTypes, Model } from 'sequelize';

export class OrganizationRoles extends Model {}

export function initOrganizationRoles(sequelize) {
  OrganizationRoles.init({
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
  name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'OrganizationRoles',
    tableName: 'organization_roles',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OrganizationRoles;
}
