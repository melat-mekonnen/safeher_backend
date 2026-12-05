import { DataTypes, Model } from 'sequelize';

export class SubmissionScores extends Model {}

export function initSubmissionScores(sequelize) {
  SubmissionScores.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  submission_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  criterion_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  score: {
    
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
  },
  reviewed_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  reviewed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'SubmissionScores',
    tableName: 'submission_scores',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["submission_id","criterion_id"],"unique":true}],
  });

  return SubmissionScores;
}
