import { DataTypes, Model } from 'sequelize';

export class ChallengeCategories extends Model {}

export function initChallengeCategories(sequelize) {
  ChallengeCategories.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  code: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  }, {
    sequelize,
    modelName: 'ChallengeCategories',
    tableName: 'challenge_categories',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return ChallengeCategories;
}
