import { Router } from 'express';
import { z } from 'zod';
import { learningController } from './learning.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const questionSchema = z.object({
  sequenceNo: z.number().int().nonnegative(),
  questionType: z.enum(['multiple_choice', 'true_false']).optional(),
  points: z.number().positive().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    question_text: z.string().min(1),
    explanation: z.string().optional(),
  })).min(1),
  options: z.array(z.object({
    sequenceNo: z.number().int().nonnegative(),
    isCorrect: z.boolean(),
    translations: z.array(z.object({
      languageCode: z.enum(['en', 'am', 'om']),
      option_text: z.string().min(1),
    })).min(1),
  })).min(2),
});

router.get('/learning/modules', optionalAuthenticate, asyncHandler(learningController.listModules));
router.get('/learning/modules/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(learningController.getModule));
router.post('/learning/modules', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE, PERMISSIONS.LEARNING_MANAGE), validate(z.object({
  categoryId: z.number().int().positive(),
  slug: z.string().trim().min(1).max(200),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    title: z.string().trim().min(1),
    summary: z.string().optional(),
  })).min(1),
}).strict()), asyncHandler(learningController.createModule));
router.patch('/learning/modules/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE, PERMISSIONS.LEARNING_MANAGE), validate(z.object({
  categoryId: z.number().int().positive().optional(),
  slug: z.string().trim().min(1).max(200).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    title: z.string().trim().min(1),
    summary: z.string().optional(),
  })).optional(),
}).strict(), idParams), asyncHandler(learningController.updateModule));
router.delete('/learning/modules/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE, PERMISSIONS.LEARNING_MANAGE), validate(empty, idParams), asyncHandler(learningController.deleteModule));

router.get('/learning/lessons', optionalAuthenticate, asyncHandler(learningController.listLessons));
router.get('/learning/lessons/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(learningController.getLesson));
router.post('/learning/lessons', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE, PERMISSIONS.LEARNING_MANAGE), validate(z.object({
  moduleId: z.number().int().positive(),
  sequenceNo: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().positive().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    title: z.string().trim().min(1),
    learning_objective: z.string().optional(),
    body: z.string().optional(),
    summary: z.string().optional(),
  })).min(1),
  media: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']).optional(),
    mediaType: z.enum(['youtube_video', 'hosted_video', 'audio', 'image', 'pdf', 'external_link']),
    title: z.string().optional(),
    externalUrl: z.string().url().optional(),
    fileId: z.number().int().positive().optional(),
    transcriptFileId: z.number().int().positive().optional(),
    sequenceNo: z.number().int().nonnegative().optional(),
  })).optional(),
}).strict()), asyncHandler(learningController.createLesson));
router.patch('/learning/lessons/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE, PERMISSIONS.LEARNING_MANAGE), validate(z.object({
  moduleId: z.number().int().positive().optional(),
  sequenceNo: z.number().int().nonnegative().optional(),
  estimatedMinutes: z.number().int().positive().nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    title: z.string().trim().min(1),
    learning_objective: z.string().optional(),
    body: z.string().optional(),
    summary: z.string().optional(),
  })).optional(),
}).strict(), idParams), asyncHandler(learningController.updateLesson));
router.delete('/learning/lessons/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE, PERMISSIONS.LEARNING_MANAGE), validate(empty, idParams), asyncHandler(learningController.deleteLesson));

router.post('/learning/lessons/:id/progress', authenticate, validate(z.object({
  status: z.enum(['in_progress', 'completed']).optional(),
  lastPositionSeconds: z.number().int().nonnegative().optional(),
}).strict(), idParams), asyncHandler(learningController.recordProgress));
router.get('/learning/progress', authenticate, asyncHandler(learningController.progress));
router.get('/learning/progress/summary', authenticate, asyncHandler(learningController.progressSummary));
router.get('/learning/modules/:id/progress', authenticate, validate(empty, idParams), asyncHandler(learningController.moduleProgress));

router.get('/quizzes', optionalAuthenticate, asyncHandler(learningController.listQuizzes));
router.get('/quizzes/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(learningController.getQuiz));
router.post('/quizzes', authenticate, authorize(PERMISSIONS.LEARNING_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  lessonId: z.number().int().positive(),
  passingScore: z.number().min(0).max(100).optional(),
  questions: z.array(questionSchema).optional(),
}).strict()), asyncHandler(learningController.createQuiz));
router.patch('/quizzes/:id', authenticate, authorize(PERMISSIONS.LEARNING_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  passingScore: z.number().min(0).max(100).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
}).strict(), idParams), asyncHandler(learningController.updateQuiz));
router.delete('/quizzes/:id', authenticate, authorize(PERMISSIONS.LEARNING_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(learningController.deleteQuiz));
router.post('/quizzes/:id/questions', authenticate, authorize(PERMISSIONS.LEARNING_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(questionSchema, idParams), asyncHandler(learningController.addQuestion));
router.post('/quizzes/:id/attempts', authenticate, validate(empty, idParams), asyncHandler(learningController.startAttempt));
router.get('/quizzes/:id/attempts', authenticate, validate(empty, idParams), asyncHandler(learningController.attemptsForQuiz));
router.get('/quiz-attempts/:id', authenticate, validate(empty, idParams), asyncHandler(learningController.getAttempt));
router.post('/quiz-attempts/:id/answers', authenticate, validate(z.object({
  answers: z.array(z.object({
    questionId: z.number().int().positive(),
    selectedOptionId: z.number().int().positive().nullable().optional(),
    answerText: z.string().optional(),
  })).min(1),
}), idParams), asyncHandler(learningController.recordAnswers));
router.post('/quiz-attempts/:id/submit', authenticate, validate(empty, idParams), asyncHandler(learningController.submitAttempt));
router.get('/quiz-attempts/:id/result', authenticate, validate(empty, idParams), asyncHandler(learningController.result));

export default router;
