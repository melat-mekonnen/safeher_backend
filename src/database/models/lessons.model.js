import { DataTypes, Model } from 'sequelize';

export class Lessons extends Model {}

export function initLessons(sequelize) {
  Lessons.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  module_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  estimated_minutes: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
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
    modelName: 'Lessons',
    tableName: 'lessons',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["module_id","sequence_no"],"unique":true}],
  });

  return Lessons;
}
