import { DataTypes, Model } from 'sequelize';

export class PlanPrices extends Model {}

export function initPlanPrices(sequelize) {
  PlanPrices.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  plan_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  currency_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  billing_period: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  amount: {
    
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  effective_from: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  effective_to: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'PlanPrices',
    tableName: 'plan_prices',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["plan_id","currency_id","billing_period","effective_from"],"unique":true}],
  });

  return PlanPrices;
}
