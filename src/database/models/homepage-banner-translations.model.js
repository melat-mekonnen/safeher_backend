import { DataTypes, Model } from 'sequelize';

export class HomepageBannerTranslations extends Model {}

export function initHomepageBannerTranslations(sequelize) {
  HomepageBannerTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  banner_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  headline: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  body: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  call_to_action_label: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  call_to_action_url: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'HomepageBannerTranslations',
    tableName: 'homepage_banner_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["banner_id","language_id"],"unique":true}],
  });

  return HomepageBannerTranslations;
}
