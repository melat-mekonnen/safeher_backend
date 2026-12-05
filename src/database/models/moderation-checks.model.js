import { DataTypes, Model } from 'sequelize';

export class ModerationChecks extends Model {}

export function initModerationChecks(sequelize) {
  ModerationChecks.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  post_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  comment_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  rule_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  check_source: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  result: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  severity: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  confidence: {
    
    type: DataTypes.DECIMAL(5, 4),
    allowNull: true,
  },
  model_version: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  checked_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ModerationChecks',
    tableName: 'moderation_checks',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ModerationChecks;
}
