import { DataTypes, Model } from 'sequelize';

export class ChallengeTemplates extends Model {}

export function initChallengeTemplates(sequelize) {
  ChallengeTemplates.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  category_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  difficulty: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "beginner",
  },
  min_team_size: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
  },
  max_team_size: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 5,
  },
  estimated_minutes: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  template_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ChallengeTemplates',
    tableName: 'challenge_templates',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ChallengeTemplates;
}
