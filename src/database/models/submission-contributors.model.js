import { DataTypes, Model } from 'sequelize';

export class SubmissionContributors extends Model {}

export function initSubmissionContributors(sequelize) {
  SubmissionContributors.init({
  submission_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'SubmissionContributors',
    tableName: 'submission_contributors',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return SubmissionContributors;
}
