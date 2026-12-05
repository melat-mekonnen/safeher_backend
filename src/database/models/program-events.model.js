import { DataTypes, Model } from 'sequelize';

export class ProgramEvents extends Model {}

export function initProgramEvents(sequelize) {
  ProgramEvents.init({
  program_id: {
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
    modelName: 'ProgramEvents',
    tableName: 'program_events',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ProgramEvents;
}
