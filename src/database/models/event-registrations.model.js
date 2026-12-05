import { DataTypes, Model } from 'sequelize';

export class EventRegistrations extends Model {}

export function initEventRegistrations(sequelize) {
  EventRegistrations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  event_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  registration_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "registered",
  },
  registered_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'EventRegistrations',
    tableName: 'event_registrations',
    underscored: true,
    timestamps: false,
  });

  return EventRegistrations;
}
