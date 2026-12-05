import { DataTypes, Model } from 'sequelize';

export class CommunityAliases extends Model {}

export function initCommunityAliases(sequelize) {
  CommunityAliases.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  alias: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  avatar_key: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'CommunityAliases',
    tableName: 'community_aliases',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return CommunityAliases;
}
