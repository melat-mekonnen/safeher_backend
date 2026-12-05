import { DataTypes, Model } from 'sequelize';

export class LearningModules extends Model {}

export function initLearningModules(sequelize) {
  LearningModules.init({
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
  slug: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  published_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'LearningModules',
    tableName: 'learning_modules',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return LearningModules;
}
