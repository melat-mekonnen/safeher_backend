import { DataTypes, Model } from 'sequelize';

export class Currencies extends Model {}

export function initCurrencies(sequelize) {
  Currencies.init({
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
  symbol: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'Currencies',
    tableName: 'currencies',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Currencies;
}
