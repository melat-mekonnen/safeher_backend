import { DataTypes, Model } from 'sequelize';

export class ProgramChallenges extends Model {}

export function initProgramChallenges(sequelize) {
  ProgramChallenges.init({
  program_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  challenge_template_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ProgramChallenges',
    tableName: 'program_challenges',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ProgramChallenges;
}
