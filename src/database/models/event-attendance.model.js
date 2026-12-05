import { DataTypes, Model } from 'sequelize';

export class EventAttendance extends Model {}

export function initEventAttendance(sequelize) {
  EventAttendance.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  registration_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  attendance_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  checked_in_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  recorded_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'EventAttendance',
    tableName: 'event_attendance',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return EventAttendance;
}
