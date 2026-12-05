import { DataTypes, Model } from 'sequelize';

export class EventLocations extends Model {}

export function initEventLocations(sequelize) {
  EventLocations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  event_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  venue_name: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  address: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  region: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  city: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  meeting_url: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  access_information: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'EventLocations',
    tableName: 'event_locations',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return EventLocations;
}
