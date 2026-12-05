import { DataTypes, Model } from 'sequelize';

export class UserRoles extends Model {}

export function initUserRoles(sequelize) {
  UserRoles.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  role_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  assigned_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  assigned_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'UserRoles',
    tableName: 'user_roles',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["user_id","role_id"],"unique":true}],
  });

  return UserRoles;
}
