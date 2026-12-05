import { DataTypes, Model } from 'sequelize';

export class Languages extends Model {}

export function initLanguages(sequelize) {
  Languages.init({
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
  name: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  native_name: {
    
    type: DataTypes.STRING,
    allowNull: true,
  },
  is_active: {
    
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  }, {
    sequelize,
    modelName: 'Languages',
    tableName: 'languages',
    underscored: true,
    timestamps: false,
    indexes: [],
  });

  return Languages;
}
