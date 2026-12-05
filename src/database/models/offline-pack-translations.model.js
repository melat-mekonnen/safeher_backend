import { DataTypes, Model } from 'sequelize';

export class OfflinePackTranslations extends Model {}

export function initOfflinePackTranslations(sequelize) {
  OfflinePackTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  pack_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'OfflinePackTranslations',
    tableName: 'offline_pack_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["pack_id","language_id"],"unique":true}],
  });

  return OfflinePackTranslations;
}
