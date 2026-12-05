import { DataTypes, Model } from 'sequelize';

export class Notifications extends Model {}

export function initNotifications(sequelize) {
  Notifications.init({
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
  notification_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  body: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  link_to: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  read_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Notifications',
    tableName: 'notifications',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Notifications;
}
