import { DataTypes, Model } from 'sequelize';

export class PartnershipApplications extends Model {}

export function initPartnershipApplications(sequelize) {
  PartnershipApplications.init({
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
  submitted_by: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  proposed_purpose: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  application_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
  },
  reviewed_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  review_note: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  submitted_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  reviewed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'PartnershipApplications',
    tableName: 'partnership_applications',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return PartnershipApplications;
}
