import { DataTypes, Model } from 'sequelize';

export class Permissions extends Model {}

export function initPermissions(sequelize) {
  Permissions.init({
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
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'Permissions',
    tableName: 'permissions',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Permissions;
}
