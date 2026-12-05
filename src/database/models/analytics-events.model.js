import { DataTypes, Model } from 'sequelize';

export class AnalyticsEvents extends Model {}

export function initAnalyticsEvents(sequelize) {
  AnalyticsEvents.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  event_code: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  organization_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  anonymous_session_id: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  occurred_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'AnalyticsEvents',
    tableName: 'analytics_events',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return AnalyticsEvents;
}
