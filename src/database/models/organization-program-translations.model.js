import { DataTypes, Model } from 'sequelize';

export class OrganizationProgramTranslations extends Model {}

export function initOrganizationProgramTranslations(sequelize) {
  OrganizationProgramTranslations.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  program_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  language_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  title: {
    
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    
    type: DataTypes.TEXT,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'OrganizationProgramTranslations',
    tableName: 'organization_program_translations',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["program_id","language_id"],"unique":true}],
  });

  return OrganizationProgramTranslations;
}
