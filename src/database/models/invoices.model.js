import { DataTypes, Model } from 'sequelize';

export class Invoices extends Model {}

export function initInvoices(sequelize) {
  Invoices.init({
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
  invoice_number: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  currency_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  issued_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  due_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  invoice_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Invoices',
    tableName: 'invoices',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Invoices;
}
