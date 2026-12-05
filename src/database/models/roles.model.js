import { DataTypes, Model } from 'sequelize';

export class Roles extends Model {}

export function initRoles(sequelize) {
  Roles.init({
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
  scope: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Roles',
    tableName: 'roles',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Roles;
}
