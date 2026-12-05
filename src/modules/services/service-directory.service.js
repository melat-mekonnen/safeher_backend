import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { NotFoundError, ValidationError, AuthorizationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { pickTranslation, saveTranslationRows, assertLanguageCode } from '../../shared/utils/translations.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { recordAudit } from '../../shared/utils/audit.js';

const now = () => new Date();
const CONTACT_TYPES = ['phone', 'email', 'hotline', 'website'];


function canManageServices(user) {
  return (user?.permissions || []).includes(PERMISSIONS.SERVICES_MANAGE);
}

async function isOrganizationMember(userId, organizationId) {
  if (!organizationId) return false;
  const member = await models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: userId, membership_status: 'active' },
  });
  return Boolean(member);
}

async function assertProviderAccess(provider, user) {
  if (canManageServices(user)) return;
  if (provider.created_by === user.id) return;
  if (provider.organization_id && await isOrganizationMember(user.id, provider.organization_id)) return;
  throw new AuthorizationError('You do not manage this service provider');
}

async function serializeProvider(provider, lang = 'en', { includeUnpublished: _includeUnpublished = false } = {}) {
  const plain = provider.get ? provider.get({ plain: true }) : provider;
  const [translation, categories, locations] = await Promise.all([
    pickTranslation(models.ServiceProviderTranslations, 'provider_id', plain.id, lang),
    models.ServiceProviderCategories.findAll({ where: { provider_id: plain.id } }),
    models.ServiceLocations.findAll({ where: { provider_id: plain.id } }),
  ]);
  const categoryIds = categories.map((link) => link.category_id);
  const categoryRows = categoryIds.length
    ? await models.ServiceCategories.findAll({ where: { id: { [Op.in]: categoryIds } } })
    : [];
  const serializedLocations = await Promise.all(locations.map(async (location) => {
    const loc = location.get({ plain: true });
    const [locationTranslation, contacts] = await Promise.all([
      pickTranslation(models.ServiceLocationTranslations, 'location_id', loc.id, lang),
      models.ServiceContacts.findAll({ where: { location_id: loc.id, is_public: true } }),
    ]);
    return {
      id: loc.id,
      locationName: loc.location_name,
      region: loc.region,
      zone: loc.zone,
      woreda: loc.woreda,
      city: loc.city,
      address: loc.address,
      latitude: loc.latitude === null ? null : Number(loc.latitude),
      longitude: loc.longitude === null ? null : Number(loc.longitude),
      lastConfirmedAt: loc.last_confirmed_at,
      translation: locationTranslation,
      contacts: contacts.map((contact) => contact.get({ plain: true })),
    };
  }));
  return {
    id: plain.id,
    organizationId: plain.organization_id,
    verificationStatus: plain.verification_status,
    createdAt: plain.created_at,
    updatedAt: plain.updated_at,
    translation,
    categories: await Promise.all(categoryRows.map(async (category) => ({
      id: category.id,
      code: category.code,
      translation: await pickTranslation(models.ServiceCategoryTranslations, 'category_id', category.id, lang),
    }))),
    locations: serializedLocations,
  };
}

async function saveLocations(providerId, locations, transaction) {
  for (const location of locations || []) {
    const row = await models.ServiceLocations.create({
      provider_id: providerId,
      location_name: location.locationName || null,
      region: location.region || null,
      zone: location.zone || null,
      woreda: location.woreda || null,
      city: location.city || null,
      address: location.address || null,
      latitude: location.latitude ?? null,
      longitude: location.longitude ?? null,
      last_confirmed_at: location.lastConfirmedAt ? new Date(location.lastConfirmedAt) : now(),
    }, { transaction });
    await saveTranslationRows(models.ServiceLocationTranslations, 'location_id', row.id, location.translations, [
      'access_information', 'service_notes',
    ], transaction);
    for (const contact of location.contacts || []) {
      if (!CONTACT_TYPES.includes(contact.contactType)) continue;
      await models.ServiceContacts.create({
        location_id: row.id,
        contact_type: contact.contactType,
        contact_value: contact.contactValue,
        is_public: contact.isPublic ?? true,
        notes: contact.notes || null,
      }, { transaction });
    }
  }
}

export const serviceDirectoryService = {
  async listCategories(lang = 'en') {
    const categories = await models.ServiceCategories.findAll({ order: [['code', 'ASC']] });
    return Promise.all(categories.map(async (category) => ({
      id: category.id,
      code: category.code,
      translation: await pickTranslation(models.ServiceCategoryTranslations, 'category_id', category.id, lang),
    })));
  },

  async createCategory(input) {
    const transaction = await sequelize.transaction();
    try {
      const category = await models.ServiceCategories.create({ code: input.code }, { transaction });
      await saveTranslationRows(models.ServiceCategoryTranslations, 'category_id', category.id, input.translations, [
        'name', 'description',
      ], transaction);
      await transaction.commit();
      return category;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateCategory(id, input) {
    const category = await models.ServiceCategories.findByPk(id);
    if (!category) throw new NotFoundError('Service category not found');
    const transaction = await sequelize.transaction();
    try {
      if (input.code) await category.update({ code: input.code }, { transaction });
      await saveTranslationRows(models.ServiceCategoryTranslations, 'category_id', id, input.translations, [
        'name', 'description',
      ], transaction);
      await transaction.commit();
      return category;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async listProviders(query = {}, viewer) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    const includeAll = query.includeAll === 'true' || query.includeAll === true;
    if (!includeAll || !canManageServices(viewer)) {
      where.verification_status = 'verified';
    } else if (query.status) {
      where.verification_status = query.status;
    }
    if (query.organizationId) where.organization_id = query.organizationId;
    if (query.search) {
      const matches = await models.ServiceProviderTranslations.findAll({
        where: { name: { [Op.iLike]: `%${query.search}%` } },
        attributes: ['provider_id'],
      });
      where.id = { [Op.in]: matches.length ? matches.map((row) => row.provider_id) : [0] };
    }
    let providerIds = null;
    if (query.categoryId) {
      const links = await models.ServiceProviderCategories.findAll({
        where: { category_id: query.categoryId },
        attributes: ['provider_id'],
      });
      providerIds = links.map((link) => link.provider_id);
      where.id = { [Op.in]: providerIds.length ? providerIds : [0] };
    }
    if (query.region || query.city) {
      const locationWhere = {};
      if (query.region) locationWhere.region = { [Op.iLike]: `%${query.region}%` };
      if (query.city) locationWhere.city = { [Op.iLike]: `%${query.city}%` };
      const locations = await models.ServiceLocations.findAll({ where: locationWhere, attributes: ['provider_id'] });
      const locationProviderIds = [...new Set(locations.map((location) => location.provider_id))];
      where.id = { [Op.in]: locationProviderIds.length ? locationProviderIds : [0] };
    }
    const result = await models.ServiceProviders.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((provider) => serializeProvider(provider, lang)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getProvider(id, lang = 'en', viewer) {
    const provider = await models.ServiceProviders.findByPk(id);
    if (!provider) throw new NotFoundError('Service provider not found');
    const privileged = canManageServices(viewer) || provider.created_by === viewer?.id
      || (provider.organization_id && viewer?.id && await isOrganizationMember(viewer.id, provider.organization_id));
    if (provider.verification_status !== 'verified' && !privileged) throw new NotFoundError('Service provider not found');
    return serializeProvider(provider, lang, { includeUnpublished: privileged });
  },

  async createProvider(user, input) {
    if (input.organizationId) {
      const organization = await models.Organizations.findByPk(input.organizationId);
      if (!organization) throw new NotFoundError('Organization not found');
      if (!canManageServices(user) && !await isOrganizationMember(user.id, input.organizationId)) {
        throw new AuthorizationError('You must be a member of the organization to register its services');
      }
    } else if (!canManageServices(user)) {
      throw new AuthorizationError('Service listings require services.manage permission or organization membership');
    }
    const transaction = await sequelize.transaction();
    try {
      const provider = await models.ServiceProviders.create({
        organization_id: input.organizationId || null,
        verification_status: 'pending',
        created_by: user.id,
        created_at: now(),
        updated_at: now(),
      }, { transaction });
      await saveTranslationRows(models.ServiceProviderTranslations, 'provider_id', provider.id, input.translations, [
        'name', 'description',
      ], transaction);
      for (const categoryId of input.categoryIds || []) {
        const category = await models.ServiceCategories.findByPk(categoryId, { transaction });
        if (!category) throw new NotFoundError(`Service category ${categoryId} not found`);
        await models.ServiceProviderCategories.create({ provider_id: provider.id, category_id: categoryId }, { transaction });
      }
      await saveLocations(provider.id, input.locations, transaction);
      await transaction.commit();
      return this.getProvider(provider.id, 'en', user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateProvider(id, user, input) {
    const provider = await models.ServiceProviders.findByPk(id);
    if (!provider) throw new NotFoundError('Service provider not found');
    await assertProviderAccess(provider, user);
    const transaction = await sequelize.transaction();
    try {
      await provider.update({
        ...(input.organizationId !== undefined ? { organization_id: input.organizationId } : {}),
        updated_at: now(),
      }, { transaction });
      await saveTranslationRows(models.ServiceProviderTranslations, 'provider_id', id, input.translations, [
        'name', 'description',
      ], transaction);
      if (input.categoryIds) {
        await models.ServiceProviderCategories.destroy({ where: { provider_id: id }, transaction });
        for (const categoryId of input.categoryIds) {
          await models.ServiceProviderCategories.create({ provider_id: id, category_id: categoryId }, { transaction });
        }
      }
      if (input.locations) {
        await models.ServiceLocations.destroy({ where: { provider_id: id }, transaction });
        await saveLocations(id, input.locations, transaction);
      }
      await transaction.commit();
      return this.getProvider(id, 'en', user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async setVerificationStatus(id, user, input, request) {
    const provider = await models.ServiceProviders.findByPk(id);
    if (!provider) throw new NotFoundError('Service provider not found');
    if (!['verified', 'rejected', 'needs_update', 'suspended', 'unverified'].includes(input.status)) {
      throw new ValidationError([{ path: 'status', message: 'Invalid verification status' }]);
    }
    const transaction = await sequelize.transaction();
    try {
      await provider.update({ verification_status: input.status, updated_at: now() }, { transaction });
      if (['verified', 'rejected', 'needs_update'].includes(input.status)) {
        await models.ServiceVerifications.create({
          provider_id: provider.id,
          reviewer_id: user.id,
          verification_result: input.status === 'suspended' ? 'rejected' : input.status,
          notes: input.notes || null,
          reviewed_at: now(),
        }, { transaction });
      }
      await recordAudit({
        actorId: user.id,
        action: `service.verification.${input.status}`,
        entityType: 'service_provider',
        entityId: provider.id,
        summary: input.notes || `Provider ${id} set to ${input.status}`,
        request,
      });
      await transaction.commit();
      return this.getProvider(id, 'en', user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async verificationHistory(id) {
    const provider = await models.ServiceProviders.findByPk(id);
    if (!provider) throw new NotFoundError('Service provider not found');
    return models.ServiceVerifications.findAll({
      where: { provider_id: id },
      order: [['reviewed_at', 'DESC']],
    });
  },
};
