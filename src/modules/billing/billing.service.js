import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError, AuthorizationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { recordAudit } from '../../shared/utils/audit.js';

const now = () => new Date();
const BILLING_PERIODS = ['monthly', 'quarterly', 'yearly'];
const INVOICE_STATUSES = ['draft', 'issued', 'partially_paid', 'paid', 'void', 'overdue'];
const SPONSORSHIP_STATUSES = ['proposed', 'approved', 'active', 'completed', 'cancelled'];
const PERIOD_DAYS = { monthly: 30, quarterly: 91, yearly: 365 };

function canManageBilling(user) {
  return (user?.permissions || []).includes(PERMISSIONS.BILLING_MANAGE)
    || (user?.permissions || []).includes(PERMISSIONS.SPONSORSHIPS_MANAGE);
}

async function isOrgAdmin(userId, organizationId) {
  const member = await models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: userId, membership_status: 'active' },
    include: [{
      model: models.OrganizationRoles,
      as: 'organizationRole',
      required: true,
      where: { code: { [Op.in]: ['owner', 'organization_admin'] } },
    }],
  });
  return Boolean(member);
}

async function isOrgMember(userId, organizationId) {
  return models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: userId, membership_status: 'active' },
  }).then(Boolean);
}

async function assertBillingAccess(organizationId, user, { adminOnly = false } = {}) {
  if (canManageBilling(user)) return;
  if (adminOnly ? await isOrgAdmin(user.id, organizationId) : await isOrgMember(user.id, organizationId)) return;
  throw new AuthorizationError('You do not have access to this organization\'s billing records');
}

function assertMoney(value, field) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ValidationError([{ path: field, message: 'Amount must be a non-negative number' }]);
  }
  return amount.toFixed(2);
}

async function invoiceTotal(invoiceId, transaction) {
  const items = await models.InvoiceItems.findAll({ where: { invoice_id: invoiceId }, transaction });
  return items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0);
}

async function refreshInvoiceStatus(invoiceId, transaction) {
  const invoice = await models.Invoices.findByPk(invoiceId, { transaction });
  const payments = await models.Payments.findAll({
    where: { invoice_id: invoiceId, payment_status: 'successful' },
    transaction,
  });
  const paid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  const total = await invoiceTotal(invoiceId, transaction);
  let status = invoice.invoice_status;
  if (status !== 'void') {
    if (paid >= total && total > 0) status = 'paid';
    else if (paid > 0) status = 'partially_paid';
    else if (invoice.due_at && new Date(invoice.due_at) < now() && status === 'issued') status = 'overdue';
  }
  if (status !== invoice.invoice_status) {
    await invoice.update({ invoice_status: status }, { transaction });
  }
  return { invoice, paid: Number(paid.toFixed(2)), total: Number(total.toFixed(2)), status };
}

async function nextInvoiceNumber(transaction) {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const latest = await models.Invoices.findOne({
    where: { invoice_number: { [Op.like]: `${prefix}%` } },
    order: [['invoice_number', 'DESC']],
    transaction,
  });
  const sequence = latest ? Number(latest.invoice_number.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(sequence).padStart(5, '0')}`;
}

async function serializeInvoice(invoice, _lang = 'en') {
  const plain = invoice.get ? invoice.get({ plain: true }) : invoice;
  const [items, currency, payments] = await Promise.all([
    models.InvoiceItems.findAll({ where: { invoice_id: plain.id } }),
    models.Currencies.findByPk(plain.currency_id),
    models.Payments.findAll({ where: { invoice_id: plain.id }, order: [['recorded_at', 'DESC']] }),
  ]);
  const categoryIds = [...new Set(items.map((item) => item.revenue_category_id))];
  const categories = categoryIds.length
    ? await models.RevenueCategories.findAll({ where: { id: { [Op.in]: categoryIds } } })
    : [];
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const total = items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0);
  const paid = payments.filter((payment) => payment.payment_status === 'successful')
    .reduce((sum, payment) => sum + Number(payment.amount), 0);
  return {
    ...plain,
    currency: currency ? { id: currency.id, code: currency.code, name: currency.name, symbol: currency.symbol } : null,
    items: items.map((item) => ({
      ...item.get({ plain: true }),
      revenueCategory: categoryById.get(item.revenue_category_id) || null,
    })),
    payments: payments.map((payment) => payment.get({ plain: true })),
    total: Number(total.toFixed(2)),
    amountPaid: Number(paid.toFixed(2)),
    amountDue: Number(Math.max(total - paid, 0).toFixed(2)),
  };
}

export const billingService = {
  // ---------------- Plans & currencies ----------------
  async listPlans(query = {}, viewer) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.includeInactive !== 'true' || !canManageBilling(viewer)) where.is_active = true;
    if (query.search) where.name = { [Op.iLike]: `%${query.search}%` };
    const result = await models.SubscriptionPlans.findAndCountAll({
      where,
      order: [['name', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (plan) => ({
      ...plan.get({ plain: true }),
      prices: (await models.PlanPrices.findAll({
        where: { plan_id: plan.id, effective_to: null },
        include: [{ model: models.Currencies, as: 'currency', attributes: ['id', 'code', 'name', 'symbol'] }],
      })).map((price) => price.get({ plain: true })),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getPlan(id) {
    const plan = await models.SubscriptionPlans.findByPk(id);
    if (!plan) throw new NotFoundError('Subscription plan not found');
    const prices = await models.PlanPrices.findAll({ where: { plan_id: id } });
    return { ...plan.get({ plain: true }), prices: prices.map((price) => price.get({ plain: true })) };
  },

  async listCurrencies() {
    return models.Currencies.findAll({ order: [['code', 'ASC']] });
  },

  async listRevenueCategories() {
    return models.RevenueCategories.findAll({ order: [['code', 'ASC']] });
  },

  async createPlan(input) {
    const transaction = await sequelize.transaction();
    try {
      const plan = await models.SubscriptionPlans.create({
        code: input.code,
        name: input.name,
        description: input.description || null,
        member_limit: input.memberLimit ?? null,
        is_active: input.isActive ?? true,
      }, { transaction });
      await savePrices(plan.id, input.prices, transaction);
      await transaction.commit();
      return this.getPlan(plan.id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updatePlan(id, input) {
    const plan = await models.SubscriptionPlans.findByPk(id);
    if (!plan) throw new NotFoundError('Subscription plan not found');
    const transaction = await sequelize.transaction();
    try {
      await plan.update({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.memberLimit !== undefined ? { member_limit: input.memberLimit } : {}),
        ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
      }, { transaction });
      if (input.prices) await savePrices(id, input.prices, transaction);
      await transaction.commit();
      return this.getPlan(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  // ---------------- Subscriptions ----------------
  async subscribe(user, input, request) {
    const price = await models.PlanPrices.findByPk(input.planPriceId);
    if (!price) throw new NotFoundError('Plan price not found');
    const plan = await models.SubscriptionPlans.findByPk(price.plan_id);
    if (!plan || !plan.is_active) throw new NotFoundError('Subscription plan not found');
    await assertBillingAccess(input.organizationId, user, { adminOnly: true });
    return sequelize.transaction(async (transaction) => {
      const existing = await models.Subscriptions.findOne({
        where: { organization_id: input.organizationId, subscription_status: { [Op.in]: ['pending', 'active', 'past_due'] } },
        transaction,
      });
      if (existing) throw new ConflictError('Organization already has an active subscription');
      const subscription = await models.Subscriptions.create({
        organization_id: input.organizationId,
        plan_price_id: price.id,
        subscription_status: 'pending',
        starts_at: null,
        ends_at: null,
        created_at: now(),
      }, { transaction });
      const invoice = await models.Invoices.create({
        organization_id: input.organizationId,
        invoice_number: await nextInvoiceNumber(transaction),
        currency_id: price.currency_id,
        issued_at: now(),
        due_at: new Date(now().getTime() + 14 * 86400000),
        invoice_status: 'issued',
        created_at: now(),
      }, { transaction });
      const category = await models.RevenueCategories.findOne({ where: { code: 'subscription' }, transaction })
        || await models.RevenueCategories.findOne({ transaction });
      if (!category) throw new NotFoundError('Revenue category is not configured');
      await models.InvoiceItems.create({
        invoice_id: invoice.id,
        revenue_category_id: category.id,
        subscription_id: subscription.id,
        description: `${plan.name} (${price.billing_period})`,
        quantity: 1,
        unit_price: price.amount,
      }, { transaction });
      await recordAudit({
        actorId: user.id,
        action: 'subscription.create',
        entityType: 'subscription',
        entityId: subscription.id,
        summary: `Plan ${plan.code} for organization ${input.organizationId}`,
        request,
      });
      return { subscription, invoice: await serializeInvoice(invoice, 'en') };
    });
  },

  async listSubscriptions(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.organizationId) {
      await assertBillingAccess(query.organizationId, user);
      where.organization_id = query.organizationId;
    } else if (!canManageBilling(user)) {
      const memberships = await models.OrganizationMembers.findAll({
        where: { user_id: user.id, membership_status: 'active', organization_role_id: { [Op.ne]: null } },
        attributes: ['organization_id'],
      });
      const adminMemberships = await models.OrganizationMembers.findAll({
        where: { user_id: user.id, membership_status: 'active' },
        include: [{
          model: models.OrganizationRoles,
          as: 'organizationRole',
          required: true,
          where: { code: { [Op.in]: ['owner', 'organization_admin'] } },
        }],
        attributes: ['organization_id'],
      });
      const orgIds = [...new Set([...memberships, ...adminMemberships].map((m) => m.organization_id))];
      where.organization_id = { [Op.in]: orgIds.length ? orgIds : [0] };
    }
    if (query.status) where.subscription_status = query.status;
    const result = await models.Subscriptions.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (subscription) => {
      const plain = subscription.get({ plain: true });
      const price = await models.PlanPrices.findByPk(plain.plan_price_id);
      const planRow = price ? await models.SubscriptionPlans.findByPk(price.plan_id) : null;
      return {
        ...plain,
        plan: planRow ? { id: planRow.id, code: planRow.code, name: planRow.name } : null,
        planPrice: price ? price.get({ plain: true }) : null,
      };
    }));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getSubscription(id, user) {
    const subscription = await models.Subscriptions.findByPk(id);
    if (!subscription) throw new NotFoundError('Subscription not found');
    await assertBillingAccess(subscription.organization_id, user);
    const plain = subscription.get({ plain: true });
    const [price, items] = await Promise.all([
      models.PlanPrices.findByPk(plain.plan_price_id),
      models.InvoiceItems.findAll({ where: { subscription_id: id } }),
    ]);
    const invoiceIds = [...new Set(items.map((item) => item.invoice_id))];
    const invoices = invoiceIds.length
      ? await Promise.all(invoiceIds.map((invoiceId) => this.getInvoice(invoiceId, user)))
      : [];
    const plan = price ? await models.SubscriptionPlans.findByPk(price.plan_id) : null;
    return { ...plain, plan, planPrice: price?.get({ plain: true }), invoices };
  },

  async cancelSubscription(id, user, request) {
    const subscription = await models.Subscriptions.findByPk(id);
    if (!subscription) throw new NotFoundError('Subscription not found');
    await assertBillingAccess(subscription.organization_id, user, { adminOnly: true });
    if (['cancelled', 'expired'].includes(subscription.subscription_status)) {
      throw new ConflictError('Subscription is already closed');
    }
    await subscription.update({ subscription_status: 'cancelled' });
    await recordAudit({ actorId: user.id, action: 'subscription.cancel', entityType: 'subscription', entityId: id, request });
    return subscription.get({ plain: true });
  },

  // ---------------- Invoices ----------------
  async listInvoices(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.organizationId) {
      await assertBillingAccess(query.organizationId, user);
      where.organization_id = query.organizationId;
    } else if (!canManageBilling(user)) {
      const memberships = await models.OrganizationMembers.findAll({
        where: { user_id: user.id, membership_status: 'active' },
        include: [{
          model: models.OrganizationRoles,
          as: 'organizationRole',
          required: true,
          where: { code: { [Op.in]: ['owner', 'organization_admin'] } },
        }],
        attributes: ['organization_id'],
      });
      const orgIds = [...new Set(memberships.map((membership) => membership.organization_id))];
      where.organization_id = { [Op.in]: orgIds.length ? orgIds : [0] };
    }
    if (query.status) where.invoice_status = query.status;
    const result = await models.Invoices.findAndCountAll({
      where,
      order: [['issued_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((invoice) => serializeInvoice(invoice)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getInvoice(id, user) {
    const invoice = await models.Invoices.findByPk(id);
    if (!invoice) throw new NotFoundError('Invoice not found');
    await assertBillingAccess(invoice.organization_id, user);
    return serializeInvoice(invoice);
  },

  async setInvoiceStatus(id, user, status, request) {
    if (!INVOICE_STATUSES.includes(status)) throw new ValidationError([{ path: 'status', message: 'Invalid invoice status' }]);
    const invoice = await models.Invoices.findByPk(id);
    if (!invoice) throw new NotFoundError('Invoice not found');
    if (!canManageBilling(user)) await assertBillingAccess(invoice.organization_id, user, { adminOnly: true });
    if (['paid', 'partially_paid'].includes(invoice.invoice_status) && status === 'void') {
      throw new ConflictError('Paid invoices cannot be voided');
    }
    await invoice.update({ invoice_status: status });
    await recordAudit({ actorId: user.id, action: `invoice.${status}`, entityType: 'invoice', entityId: id, request });
    return serializeInvoice(invoice);
  },

  // ---------------- Payments ----------------
  async recordPayment(user, input, request) {
    const invoice = await models.Invoices.findByPk(input.invoiceId);
    if (!invoice) throw new NotFoundError('Invoice not found');
    await assertBillingAccess(invoice.organization_id, user);
    if (invoice.invoice_status === 'void') throw new ConflictError('Cannot pay a void invoice');
    const amount = assertMoney(input.amount, 'amount');
    const currency = await models.Currencies.findByPk(input.currencyId || invoice.currency_id);
    if (!currency) throw new NotFoundError('Currency not found');
    if (Number(amount) <= 0) throw new ValidationError([{ path: 'amount', message: 'Amount must be greater than zero' }]);
    return sequelize.transaction(async (transaction) => {
      // Idempotency: a provider transaction reference can only be recorded once.
      if (input.providerTransactionId) {
        const duplicate = await models.Payments.findOne({
          where: { provider_transaction_id: input.providerTransactionId },
          transaction,
        });
        if (duplicate) throw new ConflictError('Payment reference has already been recorded');
      }
      const payment = await models.Payments.create({
        invoice_id: invoice.id,
        payment_provider: input.provider || 'manual',
        provider_transaction_id: input.providerTransactionId || null,
        amount,
        currency_id: currency.id,
        payment_status: input.status === 'successful' ? 'successful' : 'pending',
        paid_at: input.status === 'successful' ? now() : null,
        recorded_at: now(),
      }, { transaction });
      const summary = await refreshInvoiceStatus(invoice.id, transaction);
      // Activate pending subscription when its invoice is fully paid.
      if (summary.status === 'paid') {
        const items = await models.InvoiceItems.findAll({ where: { invoice_id: invoice.id }, transaction });
        for (const item of items) {
          if (item.subscription_id) {
            const subscription = await models.Subscriptions.findByPk(item.subscription_id, { transaction });
            if (subscription && subscription.subscription_status === 'pending') {
              const price = await models.PlanPrices.findByPk(subscription.plan_price_id, { transaction });
              const days = PERIOD_DAYS[price?.billing_period] || 30;
              await subscription.update({
                subscription_status: 'active',
                starts_at: now(),
                ends_at: new Date(now().getTime() + days * 86400000),
              }, { transaction });
            }
          }
        }
      }
      await recordAudit({
        actorId: user.id,
        action: `payment.${payment.payment_status}`,
        entityType: 'payment',
        entityId: payment.id,
        summary: `Invoice ${invoice.invoice_number} payment ${payment.payment_status}`,
        request,
      });
      return { payment: payment.get({ plain: true }), invoice: summary };
    });
  },

  async listPayments(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.invoiceId) {
      const invoice = await models.Invoices.findByPk(query.invoiceId);
      if (!invoice) throw new NotFoundError('Invoice not found');
      await assertBillingAccess(invoice.organization_id, user);
      where.invoice_id = invoice.id;
    } else if (!canManageBilling(user)) {
      // Non-privileged users only see payments on invoices of their admin organizations.
      const memberships = await models.OrganizationMembers.findAll({
        where: { user_id: user.id, membership_status: 'active' },
        include: [{
          model: models.OrganizationRoles,
          as: 'organizationRole',
          required: true,
          where: { code: { [Op.in]: ['owner', 'organization_admin'] } },
        }],
        attributes: ['organization_id'],
      });
      const orgIds = memberships.map((membership) => membership.organization_id);
      const invoices = orgIds.length
        ? await models.Invoices.findAll({ where: { organization_id: { [Op.in]: orgIds } }, attributes: ['id'] })
        : [];
      where.invoice_id = { [Op.in]: invoices.map((invoice) => invoice.id) };
    }
    if (query.status) where.payment_status = query.status;
    const result = await models.Payments.findAndCountAll({
      where,
      order: [['recorded_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  // ---------------- Sponsorships ----------------
  async listSponsorships(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.organizationId) {
      await assertBillingAccess(query.organizationId, user);
      where.organization_id = query.organizationId;
    } else if (!canManageBilling(user)) {
      const memberships = await models.OrganizationMembers.findAll({
        where: { user_id: user.id, membership_status: 'active' },
        attributes: ['organization_id'],
      });
      where.organization_id = { [Op.in]: memberships.length ? memberships.map((m) => m.organization_id) : [0] };
    }
    if (query.status) where.sponsorship_status = query.status;
    const result = await models.Sponsorships.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async getSponsorship(id, user) {
    const sponsorship = await models.Sponsorships.findByPk(id);
    if (!sponsorship) throw new NotFoundError('Sponsorship not found');
    await assertBillingAccess(sponsorship.organization_id, user);
    const [events, challenges] = await Promise.all([
      models.SponsorshipEvents.findAll({ where: { sponsorship_id: id } }),
      models.SponsorshipChallenges.findAll({ where: { sponsorship_id: id } }),
    ]);
    return {
      ...sponsorship.get({ plain: true }),
      eventIds: events.map((row) => row.event_id),
      challengeTemplateIds: challenges.map((row) => row.challenge_template_id),
    };
  },

  async createSponsorship(user, input, request) {
    const organization = await models.Organizations.findByPk(input.organizationId);
    if (!organization) throw new NotFoundError('Organization not found');
    if (!canManageBilling(user)) await assertBillingAccess(input.organizationId, user, { adminOnly: true });
    const currency = await models.Currencies.findByPk(input.currencyId);
    if (!currency) throw new NotFoundError('Currency not found');
    const amount = assertMoney(input.agreedAmount, 'agreedAmount');
    return sequelize.transaction(async (transaction) => {
      const sponsorship = await models.Sponsorships.create({
        organization_id: input.organizationId,
        title: input.title,
        description: input.description || null,
        agreed_amount: amount,
        currency_id: currency.id,
        sponsorship_status: 'proposed',
        starts_at: input.startsAt ? new Date(input.startsAt) : null,
        ends_at: input.endsAt ? new Date(input.endsAt) : null,
        created_by: user.id,
        created_at: now(),
      }, { transaction });
      for (const eventId of input.eventIds || []) {
        const event = await models.Events.findByPk(eventId, { transaction });
        if (!event) throw new NotFoundError(`Event ${eventId} not found`);
        await models.SponsorshipEvents.findOrCreate({
          where: { sponsorship_id: sponsorship.id, event_id: eventId },
          defaults: { sponsorship_id: sponsorship.id, event_id: eventId },
          transaction,
        });
      }
      for (const templateId of input.challengeTemplateIds || []) {
        const template = await models.ChallengeTemplates.findByPk(templateId, { transaction });
        if (!template) throw new NotFoundError(`Challenge template ${templateId} not found`);
        await models.SponsorshipChallenges.findOrCreate({
          where: { sponsorship_id: sponsorship.id, challenge_template_id: templateId },
          defaults: { sponsorship_id: sponsorship.id, challenge_template_id: templateId },
          transaction,
        });
      }
      await recordAudit({
        actorId: user.id,
        action: 'sponsorship.create',
        entityType: 'sponsorship',
        entityId: sponsorship.id,
        summary: input.title,
        request,
      });
      return this.getSponsorship(sponsorship.id, user);
    });
  },

  async updateSponsorship(id, user, input, request) {
    const sponsorship = await models.Sponsorships.findByPk(id);
    if (!sponsorship) throw new NotFoundError('Sponsorship not found');
    if (!canManageBilling(user)) await assertBillingAccess(sponsorship.organization_id, user);
    if (input.status && !SPONSORSHIP_STATUSES.includes(input.status)) {
      throw new ValidationError([{ path: 'status', message: 'Invalid sponsorship status' }]);
    }
    const transaction = await sequelize.transaction();
    try {
      await sponsorship.update({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.agreedAmount !== undefined ? { agreed_amount: assertMoney(input.agreedAmount, 'agreedAmount') } : {}),
        ...(input.status !== undefined ? { sponsorship_status: input.status } : {}),
        ...(input.startsAt !== undefined ? { starts_at: input.startsAt ? new Date(input.startsAt) : null } : {}),
        ...(input.endsAt !== undefined ? { ends_at: input.endsAt ? new Date(input.endsAt) : null } : {}),
      }, { transaction });
      if (input.eventIds || input.challengeTemplateIds) {
        if (input.eventIds) {
          await models.SponsorshipEvents.destroy({ where: { sponsorship_id: id }, transaction });
          for (const eventId of input.eventIds) {
            await models.SponsorshipEvents.findOrCreate({
              where: { sponsorship_id: id, event_id: eventId },
              defaults: { sponsorship_id: id, event_id: eventId },
              transaction,
            });
          }
        }
        if (input.challengeTemplateIds) {
          await models.SponsorshipChallenges.destroy({ where: { sponsorship_id: id }, transaction });
          for (const templateId of input.challengeTemplateIds) {
            await models.SponsorshipChallenges.findOrCreate({
              where: { sponsorship_id: id, challenge_template_id: templateId },
              defaults: { sponsorship_id: id, challenge_template_id: templateId },
              transaction,
            });
          }
        }
      }
      await recordAudit({
        actorId: user.id,
        action: `sponsorship.${input.status || 'update'}`,
        entityType: 'sponsorship',
        entityId: id,
        request,
      });
      await transaction.commit();
      return this.getSponsorship(id, user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};

async function savePrices(planId, prices, transaction) {
  for (const price of prices || []) {
    const currency = await models.Currencies.findOne({ where: { code: price.currencyCode }, transaction });
    if (!currency) throw new NotFoundError(`Currency '${price.currencyCode}' is not configured`);
    if (!BILLING_PERIODS.includes(price.billingPeriod)) {
      throw new ValidationError([{ path: 'prices.billingPeriod', message: `Must be one of: ${BILLING_PERIODS.join(', ')}` }]);
    }
    const amount = assertMoney(price.amount, 'prices.amount');
    await models.PlanPrices.upsert({
      plan_id: planId,
      currency_id: currency.id,
      billing_period: price.billingPeriod,
      amount,
      effective_from: price.effectiveFrom ? new Date(price.effectiveFrom) : now(),
      effective_to: price.effectiveTo ? new Date(price.effectiveTo) : null,
    }, { transaction });
  }
}
