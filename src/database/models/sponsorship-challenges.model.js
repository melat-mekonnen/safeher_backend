import { DataTypes, Model } from 'sequelize';

export class SponsorshipChallenges extends Model {}

export function initSponsorshipChallenges(sequelize) {
  SponsorshipChallenges.init({
  sponsorship_id: {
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
    modelName: 'SponsorshipChallenges',
    tableName: 'sponsorship_challenges',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return SponsorshipChallenges;
}
