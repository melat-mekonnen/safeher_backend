import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { contentService } from '../awareness-content/content.service.js';

const now = () => new Date();

async function getLanguageId(code, transaction) {
  const language = await models.Languages.findOne({ where: { code, is_active: true }, transaction });
  if (!language) throw new NotFoundError(`Language '${code}' is not configured`);
  return language.id;
}

async function saveTranslationRows(model, foreignKey, foreignId, translations, textFields, transaction) {
  for (const translation of translations || []) {
    const languageId = await getLanguageId(translation.languageCode, transaction);
    const values = { [foreignKey]: foreignId, language_id: languageId };
    for (const field of textFields) if (translation[field] !== undefined) values[field] = translation[field];
    await model.upsert(values, { transaction });
  }
}

export const learningService = {
  listModules(query) {
    return contentService.listModules(query);
  },
  getModule(id, query) {
    return contentService.getModule(id, query);
  },
  createModule(input, actorId) {
    return contentService.createModule(input, actorId);
  },
  updateModule(id, input) {
    return contentService.updateModule(id, input);
  },
  archiveModule(id) {
    return contentService.archiveModule(id);
  },
  listLessons(query) {
    return contentService.listLessons(query);
  },
  getLesson(id, query) {
    return contentService.getLesson(id, query);
  },
  createLesson(input) {
    return contentService.createLesson(input);
  },
  updateLesson(id, input) {
    return contentService.updateLesson(id, input);
  },
  archiveLesson(id) {
    return contentService.archiveLesson(id);
  },

  async recordProgress(userId, lessonId, input) {
    const lesson = await models.Lessons.findByPk(lessonId);
    if (!lesson || lesson.status !== 'published') throw new NotFoundError('Published lesson not found');
    const currentTime = now();
    const [progress] = await models.LessonProgress.findOrCreate({
      where: { user_id: userId, lesson_id: lessonId },
      defaults: {
        user_id: userId,
        lesson_id: lessonId,
        progress_status: input.status || 'in_progress',
        last_position_seconds: input.lastPositionSeconds ?? 0,
        started_at: currentTime,
        completed_at: input.status === 'completed' ? currentTime : null,
        updated_at: currentTime,
      },
    });
    if (progress.progress_status === 'completed' && input.status !== 'completed') return progress;
    await progress.update({
      progress_status: input.status || 'in_progress',
      ...(input.lastPositionSeconds !== undefined ? { last_position_seconds: input.lastPositionSeconds } : {}),
      ...(!progress.started_at ? { started_at: currentTime } : {}),
      ...(input.status === 'completed' ? { completed_at: currentTime } : {}),
      updated_at: currentTime,
    });
    return progress;
  },

  async progress(userId, query) {
    const { limit, offset, page } = pagination(query);
    const where = { user_id: userId };
    if (query.status) where.progress_status = query.status;
    const result = await models.LessonProgress.findAndCountAll({
      where,
      include: [{ model: models.Lessons, as: 'lesson', required: true }],
      order: [['updated_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async progressSummary(userId) {
    const [total, completed, inProgress] = await Promise.all([
      models.LessonProgress.count({ where: { user_id: userId } }),
      models.LessonProgress.count({ where: { user_id: userId, progress_status: 'completed' } }),
      models.LessonProgress.count({ where: { user_id: userId, progress_status: 'in_progress' } }),
    ]);
    return { totalTracked: total, completed, inProgress, completionPercentage: total ? Number(((completed / total) * 100).toFixed(2)) : 0 };
  },

  async moduleProgress(userId, moduleId) {
    const module = await models.LearningModules.findByPk(moduleId);
    if (!module || module.status !== 'published') throw new NotFoundError('Published module not found');
    const lessons = await models.Lessons.findAll({ where: { module_id: moduleId, status: 'published' }, attributes: ['id'] });
    const lessonIds = lessons.map((lesson) => lesson.id);
    const completed = lessonIds.length ? await models.LessonProgress.count({
      where: { user_id: userId, lesson_id: { [Op.in]: lessonIds }, progress_status: 'completed' },
    }) : 0;
    return { moduleId: Number(moduleId), totalLessons: lessonIds.length, completedLessons: completed, completionPercentage: lessonIds.length ? Number(((completed / lessonIds.length) * 100).toFixed(2)) : 0 };
  },

  async createQuiz(input) {
    const transaction = await sequelize.transaction();
    try {
      const lesson = await models.Lessons.findByPk(input.lessonId, { transaction });
      if (!lesson) throw new NotFoundError('Lesson not found');
      const quiz = await models.Quizzes.create({
        lesson_id: input.lessonId,
        passing_score: input.passingScore ?? 70,
        status: 'draft',
        created_at: now(),
      }, { transaction });
      for (const question of input.questions || []) {
        await this._createQuestion(quiz.id, question, transaction);
      }
      await transaction.commit();
      return this.getQuiz(quiz.id, { includeAnswers: true });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateQuiz(id, input) {
    const quiz = await models.Quizzes.findByPk(id);
    if (!quiz) throw new NotFoundError('Quiz not found');
    await quiz.update({
      ...(input.passingScore !== undefined ? { passing_score: input.passingScore } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    });
    return this.getQuiz(id, { includeAnswers: true });
  },

  async deleteQuiz(id) {
    const quiz = await models.Quizzes.findByPk(id);
    if (!quiz) throw new NotFoundError('Quiz not found');
    const attempts = await models.QuizAttempts.count({ where: { quiz_id: id } });
    if (attempts) throw new ConflictError('Quiz with attempts cannot be deleted; unpublish it instead');
    await sequelize.transaction(async (transaction) => {
      const questions = await models.QuizQuestions.findAll({ where: { quiz_id: id }, transaction });
      for (const question of questions) {
        const options = await models.QuizQuestionOptions.findAll({ where: { question_id: question.id }, transaction });
        await models.QuizOptionTranslations.destroy({ where: { option_id: { [Op.in]: options.map((row) => row.id) } }, transaction });
        await models.QuizQuestionOptions.destroy({ where: { question_id: question.id }, transaction });
        await models.QuizQuestionTranslations.destroy({ where: { question_id: question.id }, transaction });
      }
      await models.QuizQuestions.destroy({ where: { quiz_id: id }, transaction });
      await quiz.destroy({ transaction });
    });
    return { removed: true };
  },

  async _createQuestion(quizId, input, transaction) {
    const question = await models.QuizQuestions.create({
      quiz_id: quizId,
      sequence_no: input.sequenceNo,
      question_type: input.questionType || 'multiple_choice',
      points: input.points ?? 1,
    }, { transaction });
    await saveTranslationRows(models.QuizQuestionTranslations, 'question_id', question.id, input.translations, [
      'question_text', 'explanation',
    ], transaction);
    for (const option of input.options || []) {
      const optionRow = await models.QuizQuestionOptions.create({
        question_id: question.id,
        sequence_no: option.sequenceNo,
        is_correct: option.isCorrect,
      }, { transaction });
      await saveTranslationRows(models.QuizOptionTranslations, 'option_id', optionRow.id, option.translations, [
        'option_text',
      ], transaction);
    }
    return question;
  },

  async addQuestion(quizId, input) {
    const quiz = await models.Quizzes.findByPk(quizId);
    if (!quiz) throw new NotFoundError('Quiz not found');
    const transaction = await sequelize.transaction();
    try {
      const question = await this._createQuestion(quizId, input, transaction);
      await transaction.commit();
      return this.getQuestion(question.id, true);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async getQuestion(id, includeAnswers = false) {
    const question = await models.QuizQuestions.findByPk(id);
    if (!question) throw new NotFoundError('Question not found');
    const [translations, options] = await Promise.all([
      models.QuizQuestionTranslations.findAll({ where: { question_id: id } }),
      models.QuizQuestionOptions.findAll({
        where: { question_id: id },
        attributes: includeAnswers ? undefined : { exclude: ['is_correct'] },
        order: [['sequence_no', 'ASC']],
      }),
    ]);
    const translatedOptions = await Promise.all(options.map(async (option) => ({
      ...option.get({ plain: true }),
      translations: (await models.QuizOptionTranslations.findAll({ where: { option_id: option.id } })).map((row) => row.get({ plain: true })),
    })));
    return {
      ...question.get({ plain: true }),
      translations: translations.map((row) => row.get({ plain: true })),
      options: translatedOptions,
    };
  },

  async listQuizzes(query) {
    const { limit, offset, page } = pagination(query);
    const where = query.includeDrafts ? {} : { status: 'published' };
    if (query.lessonId) where.lesson_id = query.lessonId;
    const result = await models.Quizzes.findAndCountAll({ where, order: [['id', 'DESC']], limit, offset });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async getQuiz(id, options = {}) {
    const quiz = await models.Quizzes.findByPk(id);
    if (!quiz || (options.public && quiz.status !== 'published')) throw new NotFoundError('Quiz not found');
    const questions = await models.QuizQuestions.findAll({ where: { quiz_id: id }, order: [['sequence_no', 'ASC']] });
    const lang = options.lang || 'en';
    const resultQuestions = await Promise.all(questions.map(async (question) => {
      const translated = await attachQuestionTranslation(question, lang, options.includeAnswers);
      const optionsList = await models.QuizQuestionOptions.findAll({
        where: { question_id: question.id },
        attributes: options.includeAnswers ? undefined : { exclude: ['is_correct'] },
        order: [['sequence_no', 'ASC']],
      });
      return {
        ...translated,
        options: await Promise.all(optionsList.map(async (option) => ({
          id: option.id,
          sequence_no: option.sequence_no,
          translation: await attachOptionTranslation(option, lang),
          ...(options.includeAnswers ? { is_correct: option.is_correct } : {}),
        }))),
      };
    }));
    return { ...quiz.get({ plain: true }), questions: resultQuestions };
  },

  async startAttempt(userId, quizId, lang) {
    const quiz = await models.Quizzes.findByPk(quizId);
    if (!quiz || quiz.status !== 'published') throw new NotFoundError('Published quiz not found');
    const attempt = await models.QuizAttempts.create({
      quiz_id: quiz.id,
      user_id: userId,
      attempt_status: 'in_progress',
      started_at: now(),
    });
    return { attemptId: attempt.id, quiz: await this.getQuiz(quiz.id, { public: true, lang }) };
  },

  async recordAnswers(userId, attemptId, answers) {
    const attempt = await models.QuizAttempts.findByPk(attemptId);
    this._assertOwnOpenAttempt(attempt, userId);
    const questionIds = answers.map((answer) => answer.questionId);
    const questions = await models.QuizQuestions.findAll({ where: { id: { [Op.in]: questionIds }, quiz_id: attempt.quiz_id } });
    if (questions.length !== new Set(questionIds).size) throw new ValidationError([{ path: 'answers', message: 'A question does not belong to this quiz' }]);
    for (const answer of answers) {
      if (answer.selectedOptionId !== undefined && answer.selectedOptionId !== null) {
        const option = await models.QuizQuestionOptions.findOne({
          where: { id: answer.selectedOptionId, question_id: answer.questionId },
        });
        if (!option) throw new ValidationError([{ path: 'answers.selectedOptionId', message: 'Option does not belong to its question' }]);
      }
    }
    await sequelize.transaction(async (transaction) => {
      for (const answer of answers) {
        await models.QuizAttemptAnswers.upsert({
          attempt_id: attempt.id,
          question_id: answer.questionId,
          selected_option_id: answer.selectedOptionId ?? null,
          answer_text: answer.answerText ?? null,
          answered_at: now(),
        }, { transaction });
      }
    });
    return { saved: answers.length };
  },

  _assertOwnOpenAttempt(attempt, userId) {
    if (!attempt || attempt.user_id !== Number(userId)) throw new NotFoundError('Quiz attempt not found');
    if (attempt.attempt_status !== 'in_progress') throw new ConflictError('Quiz attempt is already closed');
  },

  async submitAttempt(userId, attemptId) {
    return sequelize.transaction(async (transaction) => {
      const attempt = await models.QuizAttempts.findByPk(attemptId, { transaction, lock: transaction.LOCK.UPDATE });
      this._assertOwnOpenAttempt(attempt, userId);
      const questions = await models.QuizQuestions.findAll({ where: { quiz_id: attempt.quiz_id }, transaction });
      const answers = await models.QuizAttemptAnswers.findAll({ where: { attempt_id: attempt.id }, transaction });
      const answersByQuestion = new Map(answers.map((answer) => [answer.question_id, answer]));
      let earned = 0;
      let possible = 0;
      const feedback = [];
      for (const question of questions) {
        const points = Number(question.points);
        possible += points;
        const answer = answersByQuestion.get(question.id);
        let correct = false;
        if (answer?.selected_option_id) {
          const option = await models.QuizQuestionOptions.findOne({
            where: { id: answer.selected_option_id, question_id: question.id },
            transaction,
          });
          correct = option?.is_correct === true;
        }
        if (correct) earned += points;
        feedback.push({
          questionId: question.id,
          correct,
          explanation: await questionExplanation(question.id, transaction),
        });
      }
      const score = possible ? Number(((earned / possible) * 100).toFixed(2)) : 0;
      await attempt.update({ attempt_status: 'submitted', score, submitted_at: now() }, { transaction });
      return {
        attemptId: attempt.id,
        score,
        passed: score >= Number((await models.Quizzes.findByPk(attempt.quiz_id, { transaction })).passing_score),
        feedback,
      };
    });
  },

  async getAttempt(userId, attemptId) {
    const attempt = await models.QuizAttempts.findByPk(attemptId);
    if (!attempt || attempt.user_id !== Number(userId)) throw new NotFoundError('Quiz attempt not found');
    return {
      ...attempt.get({ plain: true }),
      answers: attempt.attempt_status === 'submitted'
        ? await models.QuizAttemptAnswers.findAll({ where: { attempt_id: attempt.id } })
        : undefined,
    };
  },

  async attemptsForQuiz(userId, quizId, query) {
    const { limit, offset, page } = pagination(query);
    const result = await models.QuizAttempts.findAndCountAll({
      where: { user_id: userId, quiz_id: quizId },
      order: [['started_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async result(userId, attemptId) {
    const attempt = await models.QuizAttempts.findByPk(attemptId);
    if (!attempt || attempt.user_id !== Number(userId)) throw new NotFoundError('Quiz attempt not found');
    if (attempt.attempt_status !== 'submitted') throw new ConflictError('Quiz attempt has not been submitted');
    return this.getAttempt(userId, attemptId);
  },
};

async function attachQuestionTranslation(question, lang, includeExplanation = false) {
  const selected = await getLanguageId(lang);
  const fallback = lang === 'en' ? selected : await getLanguageId('en');
  const translation = await models.QuizQuestionTranslations.findOne({
    where: { question_id: question.id, language_id: { [Op.in]: [selected, fallback] } },
    order: [[sequelize.literal(`CASE WHEN language_id = ${selected} THEN 0 ELSE 1 END`), 'ASC']],
  });
  const result = question.get({ plain: true });
  delete result.quiz_id;
  const translationValue = translation?.get({ plain: true }) || null;
  if (translationValue && !includeExplanation) delete translationValue.explanation;
  return { ...result, translation: translationValue };
}

async function attachOptionTranslation(option, lang) {
  const selected = await getLanguageId(lang);
  const fallback = lang === 'en' ? selected : await getLanguageId('en');
  const translation = await models.QuizOptionTranslations.findOne({
    where: { option_id: option.id, language_id: { [Op.in]: [selected, fallback] } },
    order: [[sequelize.literal(`CASE WHEN language_id = ${selected} THEN 0 ELSE 1 END`), 'ASC']],
  });
  return translation?.option_text || null;
}

async function questionExplanation(questionId, transaction) {
  const translation = await models.QuizQuestionTranslations.findOne({
    where: { question_id: questionId },
    order: [['language_id', 'ASC']],
    transaction,
  });
  return translation?.explanation || null;
}
