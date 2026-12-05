import { DataTypes, Model } from 'sequelize';

export class Events extends Model {}

export function initEvents(sequelize) {
  Events.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  organization_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  event_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  event_format: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  starts_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  ends_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  capacity: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  event_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'Events',
    tableName: 'events',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Events;
}
