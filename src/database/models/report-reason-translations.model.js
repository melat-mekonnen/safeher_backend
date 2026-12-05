import { DataTypes, Model } from 'sequelize';

export class ReportReasonTranslations extends Model {}

export function initReportReasonTranslations(sequelize) {
  ReportReasonTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  reason_id: {
    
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
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ReportReasonTranslations',
    tableName: 'report_reason_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["reason_id","language_id"],"unique":true}],
  });

  return ReportReasonTranslations;
}
