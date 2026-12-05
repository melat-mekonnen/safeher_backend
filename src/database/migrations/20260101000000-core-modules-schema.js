// Creates the database tables required by the four assigned SafeHer modules:
// Authentication & User Management, Homepage & Educational Content,
// Interactive Learning & Assessments, and Scenario-Based Learning.
//
// Tables are created with Model.sync() (CREATE TABLE IF NOT EXISTS semantics).
// No existing tables are dropped or altered. Associations in this project are
// declared with constraints: false, so no foreign key constraints are emitted.
// Tables belonging to other developers' modules are intentionally not created
// here; they require their own approved migrations.

import { models } from '../model-registry.js';

// Ordered parents-before-children for readability; order is not strictly
// required because no FK constraints are created.
const TABLE_MODELS = [
  // Authentication & user management
  'Languages',
  'Roles',
  'Permissions',
  'Users',
  'UploadedFiles',
  'RolePermissions',
  'UserRoles',
  'UserPreferences',
  // Homepage & educational content
  'ContentCategories',
  'ContentCategoryTranslations',
  'LearningModules',
  'LearningModuleTranslations',
  'Lessons',
  'LessonTranslations',
  'LessonMedia',
  'LessonProgress',
  'UserSavedLessons',
  'HomepageBanners',
  'HomepageBannerTranslations',
  'HomepageFeaturedLessons',
  // Interactive learning & assessments
  'Quizzes',
  'QuizQuestions',
  'QuizQuestionTranslations',
  'QuizQuestionOptions',
  'QuizOptionTranslations',
  'QuizAttempts',
  'QuizAttemptAnswers',
  // Scenario-based learning
  'LearningScenarios',
  'ScenarioTranslations',
  'ScenarioSteps',
  'ScenarioStepTranslations',
  'ScenarioChoices',
  'ScenarioChoiceTranslations',
  'ScenarioAttempts',
  'ScenarioResponses',
];

export async function up() {
  for (const name of TABLE_MODELS) {
    const model = models[name];
    if (!model) throw new Error(`Model ${name} is not registered`);
    await model.sync();
    console.log(`  synced table: ${model.getTableName()}`);
  }
}

export async function down() {
  for (const name of [...TABLE_MODELS].reverse()) {
    await models[name].drop();
    console.log(`  dropped table: ${models[name].getTableName()}`);
  }
}
