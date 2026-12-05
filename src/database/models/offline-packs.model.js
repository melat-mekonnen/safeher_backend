import { DataTypes, Model } from 'sequelize';

export class OfflinePacks extends Model {}

export function initOfflinePacks(sequelize) {
  OfflinePacks.init({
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
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "published",
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'OfflinePacks',
    tableName: 'offline_packs',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OfflinePacks;
}
