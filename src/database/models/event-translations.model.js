import { DataTypes, Model } from 'sequelize';

export class EventTranslations extends Model {}

export function initEventTranslations(sequelize) {
  EventTranslations.init({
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
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'EventTranslations',
    tableName: 'event_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["event_id","language_id"],"unique":true}],
  });

  return EventTranslations;
}
