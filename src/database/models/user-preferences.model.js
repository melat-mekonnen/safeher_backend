import { DataTypes, Model } from 'sequelize';

export class UserPreferences extends Model {}

export function initUserPreferences(sequelize) {
  UserPreferences.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  font_scale: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "normal",
  },
  high_contrast: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  captions_enabled: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  audio_enabled: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  reduced_motion: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  notifications_enabled: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'UserPreferences',
    tableName: 'user_preferences',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return UserPreferences;
}
