import { DataTypes, Model } from 'sequelize';

export class HomepageBanners extends Model {}

export function initHomepageBanners(sequelize) {
  HomepageBanners.init({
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
  status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "draft",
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
  desktop_image_file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  mobile_image_file_id: {
    
    type: DataTypes.INTEGER,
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
  updated_at: {
    
    type: DataTypes.DATE,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'HomepageBanners',
    tableName: 'homepage_banners',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return HomepageBanners;
}
