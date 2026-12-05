import { DataTypes, Model } from 'sequelize';

export class Payments extends Model {}

export function initPayments(sequelize) {
  Payments.init({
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
  payment_provider: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  provider_transaction_id: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  amount: {
    
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  currency_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  payment_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
  },
  paid_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  recorded_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Payments',
    tableName: 'payments',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["provider_transaction_id"],"unique":true}],
  });

  return Payments;
}
