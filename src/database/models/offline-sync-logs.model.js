import { DataTypes, Model } from 'sequelize';

export class OfflineSyncLogs extends Model {}

export function initOfflineSyncLogs(sequelize) {
  OfflineSyncLogs.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  download_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sync_direction: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  sync_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  records_uploaded: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  records_downloaded: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  started_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  completed_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  error_summary: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'OfflineSyncLogs',
    tableName: 'offline_sync_logs',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OfflineSyncLogs;
}
