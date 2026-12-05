import { models } from '../model-registry.js';

const LANGUAGES = [
  { code: 'en', name: 'English', native_name: 'English' },
  { code: 'am', name: 'Amharic', native_name: 'አማርኛ' },
  { code: 'om', name: 'Afaan Oromo', native_name: 'Afaan Oromoo' },
];

const PERMISSIONS = [
  { code: 'users.read', description: 'View users' },
  { code: 'users.manage', description: 'Manage users' },
  { code: 'roles.manage', description: 'Manage roles and permissions' },
  { code: 'content.manage', description: 'Manage educational content' },
  { code: 'learning.manage', description: 'Manage learning content' },
  { code: 'scenarios.manage', description: 'Manage scenarios' },
];

const ROLES = [
  { code: 'public_user', name: 'Public User', description: 'Default registered user', scope: 'platform', permissions: [] },
  { code: 'admin', name: 'Administrator', description: 'Full platform administration', scope: 'platform', permissions: 'all' },
];

export const coreSeeder = {
  name: 'core',
  async up() {
    for (const language of LANGUAGES) {
      await models.Languages.findOrCreate({ where: { code: language.code }, defaults: language });
    }
    const permissionRows = {};
    for (const permission of PERMISSIONS) {
      const [row] = await models.Permissions.findOrCreate({
        where: { code: permission.code },
        defaults: permission,
      });
      permissionRows[permission.code] = row;
    }
    for (const role of ROLES) {
      const [roleRow] = await models.Roles.findOrCreate({
        where: { code: role.code },
        defaults: {
          code: role.code,
          name: role.name,
          description: role.description,
          scope: role.scope,
        },
      });
      if (role.permissions === 'all') {
        for (const permission of Object.values(permissionRows)) {
          await models.RolePermissions.findOrCreate({
            where: { role_id: roleRow.id, permission_id: permission.id },
            defaults: { role_id: roleRow.id, permission_id: permission.id },
          });
        }
      }
    }
  },
};
