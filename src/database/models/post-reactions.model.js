import { DataTypes, Model } from 'sequelize';

export class PostReactions extends Model {}

export function initPostReactions(sequelize) {
  PostReactions.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  post_id: {
    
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
    modelName: 'PostReactions',
    tableName: 'post_reactions',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["post_id","user_id"],"unique":true}],
  });

  return PostReactions;
}
