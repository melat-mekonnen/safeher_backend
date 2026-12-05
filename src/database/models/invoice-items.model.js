import { DataTypes, Model } from 'sequelize';

export class InvoiceItems extends Model {}

export function initInvoiceItems(sequelize) {
  InvoiceItems.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  invoice_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  revenue_category_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  subscription_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  sponsorship_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  event_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  partnership_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  description: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  quantity: {
    
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 1,
  },
  unit_price: {
    
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'InvoiceItems',
    tableName: 'invoice_items',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return InvoiceItems;
}
