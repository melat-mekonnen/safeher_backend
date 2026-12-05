import { DataTypes, Model } from 'sequelize';

export class ModerationRuleTerms extends Model {}

export function initModerationRuleTerms(sequelize) {
  ModerationRuleTerms.init({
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
  term_pattern: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  match_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "phrase",
  },
  is_active: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ModerationRuleTerms',
    tableName: 'moderation_rule_terms',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["rule_id","language_id","term_pattern"],"unique":true}],
  });

  return ModerationRuleTerms;
}
