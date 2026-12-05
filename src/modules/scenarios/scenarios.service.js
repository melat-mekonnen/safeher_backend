import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';

const now = () => new Date();
const languageCode = (query) => {
  if (query.lang && !['en', 'am', 'om'].includes(query.lang)) {
    throw new ValidationError([{ path: 'lang', message: 'Language must be en, am, or om' }]);
  }
  return query.lang || 'en';
};

async function findLanguage(code, transaction) {
  const language = await models.Languages.findOne({ where: { code, is_active: true }, transaction });
  if (!language) throw new NotFoundError(`Language '${code}' is not configured`);
  return language.id;
}

async function translate(model, foreignKey, foreignId, lang, fields, transaction) {
  const exactId = await findLanguage(lang, transaction);
  const fallbackId = lang === 'en' ? exactId : await findLanguage('en', transaction);
  const rows = await model.findAll({
    where: { [foreignKey]: foreignId, language_id: { [Op.in]: [exactId, fallbackId] } },
    transaction,
  });
  const result = rows.find((row) => row.language_id === exactId) || rows.find((row) => row.language_id === fallbackId);
  return result ? Object.fromEntries(fields.map((field) => [field, result[field]])) : null;
}

async function saveTranslations(model, foreignKey, foreignId, translations, fields, transaction) {
  for (const translation of translations || []) {
    const languageId = await findLanguage(translation.languageCode, transaction);
    const values = { [foreignKey]: foreignId, language_id: languageId };
    for (const field of fields) if (translation[field] !== undefined) values[field] = translation[field];
    await model.upsert(values, { transaction });
  }
}

async function stepSummary(step, lang) {
  const [stepTranslation, choices] = await Promise.all([
    translate(models.ScenarioStepTranslations, 'step_id', step.id, lang, ['prompt_text', 'explanation_text']),
    models.ScenarioChoices.findAll({ where: { step_id: step.id }, order: [['sequence_no', 'ASC']] }),
  ]);
  return {
    ...step.get({ plain: true }),
    translation: stepTranslation,
    choices: await Promise.all(choices.map(async (choice) => ({
      id: choice.id,
      step_id: choice.step_id,
      sequence_no: choice.sequence_no,
      next_step_id: choice.next_step_id,
      score_delta: choice.score_delta,
      translation: await translate(models.ScenarioChoiceTranslations, 'choice_id', choice.id, lang, ['choice_text', 'feedback_text']),
    }))),
  };
}

export const scenariosService = {
  async list(query) {
    const { limit, offset, page } = pagination(query);
    const where = query.includeDrafts ? {} : { status: 'published' };
    if (query.lessonId) where.lesson_id = query.lessonId;
    const result = await models.LearningScenarios.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (scenario) => ({
      ...scenario.get({ plain: true }),
      translation: await translate(models.ScenarioTranslations, 'scenario_id', scenario.id, languageCode(query), [
        'title', 'opening_context', 'learning_objective',
      ]),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async get(id, query = {}) {
    const scenario = await models.LearningScenarios.findByPk(id);
    if (!scenario || (query.public && scenario.status !== 'published')) throw new NotFoundError('Scenario not found');
    const steps = await models.ScenarioSteps.findAll({ where: { scenario_id: id }, order: [['sequence_no', 'ASC']] });
    return {
      ...scenario.get({ plain: true }),
      translation: await translate(models.ScenarioTranslations, 'scenario_id', id, languageCode(query), [
        'title', 'opening_context', 'learning_objective',
      ]),
      steps: await Promise.all(steps.map((step) => stepSummary(step, languageCode(query)))),
    };
  },

  async create(input, actorId) {
    const transaction = await sequelize.transaction();
    try {
      const lesson = await models.Lessons.findByPk(input.lessonId, { transaction });
      if (!lesson) throw new NotFoundError('Lesson not found');
      const scenario = await models.LearningScenarios.create({
        lesson_id: input.lessonId,
        scenario_code: input.scenarioCode,
        status: 'draft',
        created_by: actorId,
        created_at: now(),
      }, { transaction });
      await saveTranslations(models.ScenarioTranslations, 'scenario_id', scenario.id, input.translations, [
        'title', 'opening_context', 'learning_objective',
      ], transaction);
      await transaction.commit();
      return this.get(scenario.id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async update(id, input) {
    const scenario = await models.LearningScenarios.findByPk(id);
    if (!scenario) throw new NotFoundError('Scenario not found');
    const transaction = await sequelize.transaction();
    try {
      await scenario.update({
        ...(input.lessonId !== undefined ? { lesson_id: input.lessonId } : {}),
        ...(input.scenarioCode !== undefined ? { scenario_code: input.scenarioCode } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        updated_at: now(),
      }, { transaction });
      if (input.translations) await saveTranslations(models.ScenarioTranslations, 'scenario_id', id, input.translations, [
        'title', 'opening_context', 'learning_objective',
      ], transaction);
      await transaction.commit();
      return this.get(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async archive(id) {
    const scenario = await models.LearningScenarios.findByPk(id);
    if (!scenario) throw new NotFoundError('Scenario not found');
    await scenario.update({ status: 'archived', updated_at: now() });
    return { archived: true };
  },

  async listSteps(scenarioId, query) {
    const scenario = await models.LearningScenarios.findByPk(scenarioId);
    if (!scenario || (query.public && scenario.status !== 'published')) throw new NotFoundError('Scenario not found');
    const steps = await models.ScenarioSteps.findAll({ where: { scenario_id: scenarioId }, order: [['sequence_no', 'ASC']] });
    return Promise.all(steps.map((step) => stepSummary(step, languageCode(query))));
  },

  async createStep(scenarioId, input) {
    const scenario = await models.LearningScenarios.findByPk(scenarioId);
    if (!scenario) throw new NotFoundError('Scenario not found');
    const transaction = await sequelize.transaction();
    try {
      const step = await models.ScenarioSteps.create({
        scenario_id: scenarioId,
        sequence_no: input.sequenceNo,
        step_type: input.stepType || 'question',
        is_terminal: input.isTerminal ?? false,
      }, { transaction });
      await saveTranslations(models.ScenarioStepTranslations, 'step_id', step.id, input.translations, [
        'prompt_text', 'explanation_text',
      ], transaction);
      await transaction.commit();
      return stepSummary(step, input.lang || 'en');
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateStep(stepId, input) {
    const step = await models.ScenarioSteps.findByPk(stepId);
    if (!step) throw new NotFoundError('Scenario step not found');
    const transaction = await sequelize.transaction();
    try {
      await step.update({
        ...(input.sequenceNo !== undefined ? { sequence_no: input.sequenceNo } : {}),
        ...(input.stepType !== undefined ? { step_type: input.stepType } : {}),
        ...(input.isTerminal !== undefined ? { is_terminal: input.isTerminal } : {}),
      }, { transaction });
      if (input.translations) await saveTranslations(models.ScenarioStepTranslations, 'step_id', step.id, input.translations, [
        'prompt_text', 'explanation_text',
      ], transaction);
      await transaction.commit();
      return stepSummary(step, input.lang || 'en');
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteStep(stepId) {
    const step = await models.ScenarioSteps.findByPk(stepId);
    if (!step) throw new NotFoundError('Scenario step not found');
    const used = await models.ScenarioResponses.count({ where: { step_id: stepId } });
    if (used) throw new ConflictError('Step has recorded learner responses and cannot be deleted');
    await sequelize.transaction(async (transaction) => {
      const choices = await models.ScenarioChoices.findAll({ where: { step_id: stepId }, attributes: ['id'], transaction });
      await models.ScenarioChoiceTranslations.destroy({
        where: { choice_id: { [Op.in]: choices.map((choice) => choice.id) } },
        transaction,
      });
      await models.ScenarioChoices.destroy({ where: { step_id: stepId }, transaction });
      await models.ScenarioStepTranslations.destroy({ where: { step_id: stepId }, transaction });
      await step.destroy({ transaction });
    });
    return { removed: true };
  },

  async createChoice(stepId, input) {
    const step = await models.ScenarioSteps.findByPk(stepId);
    if (!step) throw new NotFoundError('Scenario step not found');
    if (input.nextStepId) {
      const next = await models.ScenarioSteps.findByPk(input.nextStepId);
      if (!next || next.scenario_id !== step.scenario_id) {
        throw new ValidationError([{ path: 'nextStepId', message: 'Destination must belong to this scenario' }]);
      }
      if (await this._wouldCreateCycle(step.id, next.id)) {
        throw new ValidationError([{ path: 'nextStepId', message: 'Branching cycles are not allowed' }]);
      }
    }
    const transaction = await sequelize.transaction();
    try {
      const choice = await models.ScenarioChoices.create({
        step_id: stepId,
        sequence_no: input.sequenceNo,
        next_step_id: input.nextStepId || null,
        score_delta: input.scoreDelta ?? 0,
        is_recommended: input.isRecommended ?? false,
      }, { transaction });
      await saveTranslations(models.ScenarioChoiceTranslations, 'choice_id', choice.id, input.translations, [
        'choice_text', 'feedback_text',
      ], transaction);
      await transaction.commit();
      return choice;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateChoice(choiceId, input) {
    const choice = await models.ScenarioChoices.findByPk(choiceId);
    if (!choice) throw new NotFoundError('Scenario choice not found');
    if (input.nextStepId) {
      const [source, next] = await Promise.all([
        models.ScenarioSteps.findByPk(choice.step_id),
        models.ScenarioSteps.findByPk(input.nextStepId),
      ]);
      if (!source || !next || source.scenario_id !== next.scenario_id) {
        throw new ValidationError([{ path: 'nextStepId', message: 'Destination must belong to this scenario' }]);
      }
      if (await this._wouldCreateCycle(source.id, next.id, choice.id)) {
        throw new ValidationError([{ path: 'nextStepId', message: 'Branching cycles are not allowed' }]);
      }
    }
    const transaction = await sequelize.transaction();
    try {
      await choice.update({
        ...(input.sequenceNo !== undefined ? { sequence_no: input.sequenceNo } : {}),
        ...(input.nextStepId !== undefined ? { next_step_id: input.nextStepId } : {}),
        ...(input.scoreDelta !== undefined ? { score_delta: input.scoreDelta } : {}),
        ...(input.isRecommended !== undefined ? { is_recommended: input.isRecommended } : {}),
      }, { transaction });
      if (input.translations) await saveTranslations(models.ScenarioChoiceTranslations, 'choice_id', choiceId, input.translations, [
        'choice_text', 'feedback_text',
      ], transaction);
      await transaction.commit();
      return choice;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteChoice(choiceId) {
    const choice = await models.ScenarioChoices.findByPk(choiceId);
    if (!choice) throw new NotFoundError('Scenario choice not found');
    const used = await models.ScenarioResponses.count({ where: { choice_id: choiceId } });
    if (used) throw new ConflictError('Choice has recorded learner responses and cannot be deleted');
    await sequelize.transaction(async (transaction) => {
      await models.ScenarioChoiceTranslations.destroy({ where: { choice_id: choiceId }, transaction });
      await choice.destroy({ transaction });
    });
    return { removed: true };
  },

  async _wouldCreateCycle(sourceStepId, targetStepId, excludeChoiceId) {
    const visited = new Set();
    const pending = [targetStepId];
    while (pending.length) {
      const stepId = pending.pop();
      if (stepId === sourceStepId) return true;
      if (visited.has(stepId)) continue;
      visited.add(stepId);
      const where = { step_id: stepId, next_step_id: { [Op.ne]: null } };
      if (excludeChoiceId) where.id = { [Op.ne]: excludeChoiceId };
      const choices = await models.ScenarioChoices.findAll({ where, attributes: ['next_step_id'] });
      pending.push(...choices.map((choice) => choice.next_step_id));
    }
    return false;
  },

  async startAttempt(userId, scenarioId, lang) {
    const scenario = await models.LearningScenarios.findOne({ where: { id: scenarioId, status: 'published' } });
    if (!scenario) throw new NotFoundError('Published scenario not found');
    const firstStep = await models.ScenarioSteps.findOne({ where: { scenario_id: scenario.id }, order: [['sequence_no', 'ASC']] });
    if (!firstStep) throw new ConflictError('Scenario has no steps');
    const attempt = await models.ScenarioAttempts.create({
      scenario_id: scenario.id,
      user_id: userId,
      attempt_status: 'in_progress',
      started_at: now(),
    });
    return {
      attemptId: attempt.id,
      scenario: await translate(models.ScenarioTranslations, 'scenario_id', scenario.id, lang, [
        'title', 'opening_context', 'learning_objective',
      ]),
      currentStep: await stepSummary(firstStep, lang || 'en'),
    };
  },

  async getAttempt(userId, attemptId, lang = 'en') {
    const attempt = await models.ScenarioAttempts.findByPk(attemptId);
    if (!attempt || attempt.user_id !== Number(userId)) throw new NotFoundError('Scenario attempt not found');
    const responses = await models.ScenarioResponses.findAll({
      where: { attempt_id: attempt.id },
      order: [['responded_at', 'ASC'], ['id', 'ASC']],
    });
    const steps = await Promise.all(responses.map(async (response) => ({
      ...response.get({ plain: true }),
      choiceFeedback: await translate(models.ScenarioChoiceTranslations, 'choice_id', response.choice_id, lang, ['choice_text', 'feedback_text']),
    })));
    const current = attempt.attempt_status === 'in_progress' ? await this._currentStep(attempt) : null;
    return {
      ...attempt.get({ plain: true }),
      responses: steps,
      currentStep: current ? await stepSummary(current, lang) : null,
    };
  },

  async respond(userId, attemptId, choiceId, lang = 'en') {
    return sequelize.transaction(async (transaction) => {
      const attempt = await models.ScenarioAttempts.findByPk(attemptId, { transaction, lock: transaction.LOCK.UPDATE });
      this._assertOwnOpenAttempt(attempt, userId);
      const current = await this._currentStep(attempt, transaction);
      if (!current || current.is_terminal) throw new ConflictError('Scenario has no next decision to record');
      const choice = await models.ScenarioChoices.findOne({
        where: { id: choiceId, step_id: current.id },
        transaction,
      });
      if (!choice) throw new ValidationError([{ path: 'choiceId', message: 'Choice is not valid for the current step' }]);
      const nextStep = await this._nextStep(current, choice, attempt.scenario_id, transaction);
      await models.ScenarioResponses.create({
        attempt_id: attempt.id,
        step_id: current.id,
        choice_id: choice.id,
        responded_at: now(),
      }, { transaction });
      const score = Number(attempt.score || 0) + Number(choice.score_delta || 0);
      if (!nextStep || nextStep.is_terminal) {
        await attempt.update({ attempt_status: 'completed', score, completed_at: now() }, { transaction });
      } else {
        await attempt.update({ score }, { transaction });
      }
      return {
        attemptId: attempt.id,
        completed: !nextStep || nextStep.is_terminal,
        score,
        feedback: await translate(models.ScenarioChoiceTranslations, 'choice_id', choice.id, lang, ['feedback_text'], transaction),
        nextStep: nextStep ? await stepSummary(nextStep, lang) : null,
      };
    });
  },

  async _currentStep(attempt, transaction) {
    const steps = await models.ScenarioSteps.findAll({
      where: { scenario_id: attempt.scenario_id },
      order: [['sequence_no', 'ASC']],
      transaction,
    });
    const responses = await models.ScenarioResponses.findAll({
      where: { attempt_id: attempt.id },
      order: [['responded_at', 'ASC'], ['id', 'ASC']],
      transaction,
    });
    if (!steps.length) return null;
    let current = steps[0];
    for (const response of responses) {
      if (response.step_id !== current.id) throw new ConflictError('Scenario attempt history contains an invalid transition');
      const choice = await models.ScenarioChoices.findByPk(response.choice_id, { transaction });
      if (!choice) throw new ConflictError('Scenario attempt references a missing choice');
      current = await this._nextStep(current, choice, attempt.scenario_id, transaction, responses.map((row) => row.step_id));
      if (!current && response !== responses[responses.length - 1]) throw new ConflictError('Scenario path ended before the latest response');
    }
    return current;
  },

  async _nextStep(current, choice, scenarioId, transaction, visitedStepIds = []) {
    if (choice.next_step_id) {
      const target = await models.ScenarioSteps.findOne({
        where: { id: choice.next_step_id, scenario_id: scenarioId },
        transaction,
      });
      if (!target || visitedStepIds.includes(target.id)) throw new ConflictError('Branching destination is invalid or already visited');
      return target;
    }
    const next = await models.ScenarioSteps.findOne({
      where: { scenario_id: scenarioId, sequence_no: { [Op.gt]: current.sequence_no } },
      order: [['sequence_no', 'ASC']],
      transaction,
    });
    if (next && visitedStepIds.includes(next.id)) throw new ConflictError('Scenario path would repeat an answered step');
    return next;
  },

  _assertOwnOpenAttempt(attempt, userId) {
    if (!attempt || attempt.user_id !== Number(userId)) throw new NotFoundError('Scenario attempt not found');
    if (attempt.attempt_status !== 'in_progress') throw new ConflictError('Scenario attempt is already closed');
  },

  async complete(userId, attemptId) {
    return sequelize.transaction(async (transaction) => {
      const attempt = await models.ScenarioAttempts.findByPk(attemptId, { transaction, lock: transaction.LOCK.UPDATE });
      this._assertOwnOpenAttempt(attempt, userId);
      const current = await this._currentStep(attempt, transaction);
      if (!current?.is_terminal) throw new ConflictError('Scenario cannot be completed before reaching a terminal step');
      await attempt.update({ attempt_status: 'completed', completed_at: now() }, { transaction });
      return { attemptId: attempt.id, status: 'completed', score: Number(attempt.score || 0) };
    });
  },

  async abandon(userId, attemptId) {
    const attempt = await models.ScenarioAttempts.findByPk(attemptId);
    this._assertOwnOpenAttempt(attempt, userId);
    await attempt.update({ attempt_status: 'abandoned' });
    return { attemptId: attempt.id, status: 'abandoned' };
  },

  async history(userId, query) {
    const { limit, offset, page } = pagination(query);
    const result = await models.ScenarioAttempts.findAndCountAll({
      where: { user_id: userId },
      order: [['started_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async historySummary(userId) {
    const [total, completed, inProgress, abandoned] = await Promise.all([
      models.ScenarioAttempts.count({ where: { user_id: userId } }),
      models.ScenarioAttempts.count({ where: { user_id: userId, attempt_status: 'completed' } }),
      models.ScenarioAttempts.count({ where: { user_id: userId, attempt_status: 'in_progress' } }),
      models.ScenarioAttempts.count({ where: { user_id: userId, attempt_status: 'abandoned' } }),
    ]);
    return { totalAttempts: total, completed, inProgress, abandoned };
  },
};
