import { DataTypes, Model } from 'sequelize';

export class Subscriptions extends Model {}

export function initSubscriptions(sequelize) {
  Subscriptions.init({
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
  plan_price_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  subscription_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
  },
  starts_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  ends_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Subscriptions',
    tableName: 'subscriptions',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Subscriptions;
}
