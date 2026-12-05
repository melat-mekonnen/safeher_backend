import { DataTypes, Model } from 'sequelize';

export class Partnerships extends Model {}

export function initPartnerships(sequelize) {
  Partnerships.init({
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
  application_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  agreement_file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  partnership_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "active",
  },
  starts_on: {
    
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  ends_on: {
    
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  approved_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Partnerships',
    tableName: 'partnerships',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Partnerships;
}
