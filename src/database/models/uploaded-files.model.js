import { DataTypes, Model } from 'sequelize';

export class UploadedFiles extends Model {}

export function initUploadedFiles(sequelize) {
  UploadedFiles.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  owner_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  storage_key: {
    
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  original_filename: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  mime_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  size_bytes: {
    
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  visibility: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "private",
  },
  created_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'UploadedFiles',
    tableName: 'uploaded_files',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return UploadedFiles;
}
