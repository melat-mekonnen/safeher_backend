import { DataTypes, Model } from 'sequelize';

export class ReportReasons extends Model {}

export function initReportReasons(sequelize) {
  ReportReasons.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  code: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  is_active: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  }, {
    sequelize,
    modelName: 'ReportReasons',
    tableName: 'report_reasons',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ReportReasons;
}
