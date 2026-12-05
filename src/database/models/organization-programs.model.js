import { DataTypes, Model } from 'sequelize';

export class OrganizationPrograms extends Model {}

export function initOrganizationPrograms(sequelize) {
  OrganizationPrograms.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  organization_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  program_code: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  program_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  starts_on: {
    
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  ends_on: {
    
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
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
    modelName: 'OrganizationPrograms',
    tableName: 'organization_programs',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["organization_id","program_code"],"unique":true}],
  });

  return OrganizationPrograms;
}
