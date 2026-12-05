import { DataTypes, Model } from 'sequelize';

export class ScoringCriteria extends Model {}

export function initScoringCriteria(sequelize) {
  ScoringCriteria.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  template_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  code: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  max_score: {
    
    type: DataTypes.DECIMAL(6, 2),
    allowNull: false,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ScoringCriteria',
    tableName: 'scoring_criteria',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["template_id","code"],"unique":true}],
  });

  return ScoringCriteria;
}
