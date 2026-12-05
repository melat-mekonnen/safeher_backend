import { DataTypes, Model } from 'sequelize';

export class HomepageFeaturedLessons extends Model {}

export function initHomepageFeaturedLessons(sequelize) {
  HomepageFeaturedLessons.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  lesson_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  starts_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  ends_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  created_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'HomepageFeaturedLessons',
    tableName: 'homepage_featured_lessons',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return HomepageFeaturedLessons;
}
