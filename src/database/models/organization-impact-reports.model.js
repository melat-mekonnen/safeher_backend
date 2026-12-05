import { DataTypes, Model } from 'sequelize';

export class OrganizationImpactReports extends Model {}

export function initOrganizationImpactReports(sequelize) {
  OrganizationImpactReports.init({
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
  generated_by: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  report_file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  period_start: {
    
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  period_end: {
    
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  generated_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'OrganizationImpactReports',
    tableName: 'organization_impact_reports',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OrganizationImpactReports;
}
