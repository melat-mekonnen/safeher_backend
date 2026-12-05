import { DataTypes, Model } from 'sequelize';

export class RolePermissions extends Model {}

export function initRolePermissions(sequelize) {
  RolePermissions.init({
  role_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  permission_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'RolePermissions',
    tableName: 'role_permissions',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return RolePermissions;
}
