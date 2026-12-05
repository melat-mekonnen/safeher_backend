import { DataTypes, Model } from 'sequelize';

export class ProgramParticipants extends Model {}

export function initProgramParticipants(sequelize) {
  ProgramParticipants.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  program_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  participation_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "active",
  },
  consent_to_share_identity: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  joined_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ProgramParticipants',
    tableName: 'program_participants',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["program_id","user_id"],"unique":true}],
  });

  return ProgramParticipants;
}
