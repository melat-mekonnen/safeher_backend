import { DataTypes, Model } from 'sequelize';

export class ModerationRules extends Model {}

export function initModerationRules(sequelize) {
  ModerationRules.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  rule_code: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  rule_category: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  action: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  severity: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  is_enabled: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  updated_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ModerationRules',
    tableName: 'moderation_rules',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ModerationRules;
}
