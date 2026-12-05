import { DataTypes, Model } from 'sequelize';

export class DiscussionCategoryTranslations extends Model {}

export function initDiscussionCategoryTranslations(sequelize) {
  DiscussionCategoryTranslations.init({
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
    modelName: 'DiscussionCategoryTranslations',
    tableName: 'discussion_category_translations',
    underscored: true,
    timestamps: false,
  });

  return DiscussionCategoryTranslations;
}
