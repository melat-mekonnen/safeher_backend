import { DataTypes, Model } from 'sequelize';

export class ModerationReviews extends Model {}

export function initModerationReviews(sequelize) {
  ModerationReviews.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  report_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  moderation_check_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  moderator_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  decision: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  review_note: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  reviewed_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'ModerationReviews',
    tableName: 'moderation_reviews',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ModerationReviews;
}
