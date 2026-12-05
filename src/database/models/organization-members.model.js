import { DataTypes, Model } from 'sequelize';

export class OrganizationMembers extends Model {}

export function initOrganizationMembers(sequelize) {
  OrganizationMembers.init({
  id: {
    primaryKey: true,
    type: DataTypes.INTEGER,
    allowNull: false,
    autoIncrement: true,
  },
  organization_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  user_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  organization_role_id: {
    
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  membership_status: {
    
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "active",
  },
  joined_at: {
    
    type: DataTypes.DATE,
    allowNull: false,
  },
  invited_by: {
    
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  }, {
    sequelize,
    modelName: 'OrganizationMembers',
    tableName: 'organization_members',
    underscored: true,
    timestamps: false,
    indexes: [{"fields":["organization_id","user_id"],"unique":true}],
  });

  return OrganizationMembers;
}
