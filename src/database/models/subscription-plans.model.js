import { DataTypes, Model } from 'sequelize';

export class SubscriptionPlans extends Model {}

export function initSubscriptionPlans(sequelize) {
  SubscriptionPlans.init({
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
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  member_limit: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  is_active: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  }, {
    sequelize,
    modelName: 'SubscriptionPlans',
    tableName: 'subscription_plans',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return SubscriptionPlans;
}
