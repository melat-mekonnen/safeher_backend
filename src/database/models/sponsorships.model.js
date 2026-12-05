import { DataTypes, Model } from 'sequelize';

export class Sponsorships extends Model {}

export function initSponsorships(sequelize) {
  Sponsorships.init({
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
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  agreed_amount: {
    
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  currency_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sponsorship_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "proposed",
  },
  starts_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  ends_at: {
    
    type: DataTypes.DATE,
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
  }, {
    sequelize,
    modelName: 'Sponsorships',
    tableName: 'sponsorships',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Sponsorships;
}
