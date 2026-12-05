import { DataTypes, Model } from 'sequelize';

export class ModerationRuleTranslations extends Model {}

export function initModerationRuleTranslations(sequelize) {
  ModerationRuleTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  rule_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  label: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  explanation: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  reviewer_guidance: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ModerationRuleTranslations',
    tableName: 'moderation_rule_translations',
    underscored: true,
    timestamps: false,
  });

  return ModerationRuleTranslations;
}
