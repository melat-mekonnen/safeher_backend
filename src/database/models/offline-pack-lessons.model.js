import { DataTypes, Model } from 'sequelize';

export class OfflinePackLessons extends Model {}

export function initOfflinePackLessons(sequelize) {
  OfflinePackLessons.init({
  pack_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  lesson_id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'OfflinePackLessons',
    tableName: 'offline_pack_lessons',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return OfflinePackLessons;
}
