import { DataTypes, Model } from 'sequelize';

export class AnalyticsEventAttributes extends Model {}

export function initAnalyticsEventAttributes(sequelize) {
  AnalyticsEventAttributes.init({
  event_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  attribute_code: {
    primaryKey: true,
    type: DataTypes.STRING,
    allowNull: false,
  },
  attribute_value: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  value_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "text",
  },
  }, {
    sequelize,
    modelName: 'AnalyticsEventAttributes',
    tableName: 'analytics_event_attributes',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return AnalyticsEventAttributes;
}
