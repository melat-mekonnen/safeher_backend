import { DataTypes, Model } from 'sequelize';

export class EventFeedback extends Model {}

export function initEventFeedback(sequelize) {
  EventFeedback.init({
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
  rating: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  feedback_text: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  submitted_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'EventFeedback',
    tableName: 'event_feedback',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return EventFeedback;
}
