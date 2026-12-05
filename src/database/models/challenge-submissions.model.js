import { DataTypes, Model } from 'sequelize';

export class ChallengeSubmissions extends Model {}

export function initChallengeSubmissions(sequelize) {
  ChallengeSubmissions.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  room_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  task_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  submitted_by: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  response_text: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  submission_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "submitted",
  },
  submitted_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ChallengeSubmissions',
    tableName: 'challenge_submissions',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["room_id","task_id"],"unique":true}],
  });

  return ChallengeSubmissions;
}
