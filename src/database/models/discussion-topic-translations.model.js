import { DataTypes, Model } from 'sequelize';

export class DiscussionTopicTranslations extends Model {}

export function initDiscussionTopicTranslations(sequelize) {
  DiscussionTopicTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  topic_id: {
    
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
  context_text: {
    
    type: DataTypes.TEXT,
    allowNull: false,
  },
  discussion_question: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'DiscussionTopicTranslations',
    tableName: 'discussion_topic_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["topic_id","language_id"],"unique":true}],
  });

  return DiscussionTopicTranslations;
}
