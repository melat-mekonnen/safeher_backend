import { DataTypes, Model } from 'sequelize';

export class ServiceCategoryTranslations extends Model {}

export function initServiceCategoryTranslations(sequelize) {
  ServiceCategoryTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  category_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'ServiceCategoryTranslations',
    tableName: 'service_category_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["category_id","language_id"],"unique":true}],
  });

  return ServiceCategoryTranslations;
}
