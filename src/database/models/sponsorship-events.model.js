import { DataTypes, Model } from 'sequelize';

export class SponsorshipEvents extends Model {}

export function initSponsorshipEvents(sequelize) {
  SponsorshipEvents.init({
  sponsorship_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  event_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'SponsorshipEvents',
    tableName: 'sponsorship_events',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return SponsorshipEvents;
}
