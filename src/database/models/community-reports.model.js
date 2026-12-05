import { DataTypes, Model } from 'sequelize';

export class CommunityReports extends Model {}

export function initCommunityReports(sequelize) {
  CommunityReports.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  reporter_user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  post_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  comment_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  reason_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  details: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  report_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "open",
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'CommunityReports',
    tableName: 'community_reports',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return CommunityReports;
}
