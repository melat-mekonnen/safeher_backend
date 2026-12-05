import { DataTypes, Model } from 'sequelize';

export class OrganizationTypes extends Model {}

export function initOrganizationTypes(sequelize) {
  OrganizationTypes.init({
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
    modelName: 'OrganizationTypes',
    tableName: 'organization_types',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OrganizationTypes;
}
