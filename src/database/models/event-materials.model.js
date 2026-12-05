import { DataTypes, Model } from 'sequelize';

export class EventMaterials extends Model {}

export function initEventMaterials(sequelize) {
  EventMaterials.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  event_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  file_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  material_type: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  uploaded_by: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  uploaded_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  }, {
    sequelize,
    modelName: 'EventMaterials',
    tableName: 'event_materials',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return EventMaterials;
}
