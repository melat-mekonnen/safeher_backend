import { DataTypes, Model } from 'sequelize';

export class CommentReactions extends Model {}

export function initCommentReactions(sequelize) {
  CommentReactions.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  comment_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  reaction_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'CommentReactions',
    tableName: 'comment_reactions',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["comment_id","user_id"],"unique":true}],
  });

  return CommentReactions;
}
