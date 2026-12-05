import { DataTypes, Model } from 'sequelize';

export class UserOfflinePackDownloads extends Model {}

export function initUserOfflinePackDownloads(sequelize) {
  UserOfflinePackDownloads.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  pack_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  download_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "queued",
  },
  content_version: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  downloaded_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  last_synced_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  last_error: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'UserOfflinePackDownloads',
    tableName: 'user_offline_pack_downloads',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["user_id","pack_id"],"unique":true}],
  });

  return UserOfflinePackDownloads;
}
