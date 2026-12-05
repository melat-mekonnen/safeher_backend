import { DataTypes, Model } from 'sequelize';

export class Users extends Model {}

export function initUsers(sequelize) {
  Users.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  display_name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  phone: {
    
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  avatar_file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  password_hash: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  account_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "active",
  },
  email_verified_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  phone_verified_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'Users',
    tableName: 'users',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Users;
}
