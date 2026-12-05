import { DataTypes, Model } from 'sequelize';

export class AuditLogs extends Model {}

export function initAuditLogs(sequelize) {
  AuditLogs.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  actor_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  action: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  entity_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  entity_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  summary: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  ip_address: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  user_agent: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'AuditLogs',
    tableName: 'audit_logs',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return AuditLogs;
}
