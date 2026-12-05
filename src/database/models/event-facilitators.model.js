import { DataTypes, Model } from 'sequelize';

export class EventFacilitators extends Model {}

export function initEventFacilitators(sequelize) {
  EventFacilitators.init({
  event_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  facilitator_role: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "facilitator",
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
    modelName: 'EventFacilitators',
    tableName: 'event_facilitators',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return EventFacilitators;
}
