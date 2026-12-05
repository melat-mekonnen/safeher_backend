import { DataTypes, Model } from 'sequelize';

export class LessonMedia extends Model {}

export function initLessonMedia(sequelize) {
  LessonMedia.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  lesson_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  media_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  external_url: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  transcript_file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  sequence_no: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'LessonMedia',
    tableName: 'lesson_media',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return LessonMedia;
}
