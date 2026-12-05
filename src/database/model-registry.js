import { sequelize } from './sequelize.js';
import { Languages, initLanguages } from './models/languages.model.js';
import { Users, initUsers } from './models/users.model.js';
import { Roles, initRoles } from './models/roles.model.js';
import { Permissions, initPermissions } from './models/permissions.model.js';
import { RolePermissions, initRolePermissions } from './models/role-permissions.model.js';
import { UserRoles, initUserRoles } from './models/user-roles.model.js';
import { UserPreferences, initUserPreferences } from './models/user-preferences.model.js';
import { OrganizationTypes, initOrganizationTypes } from './models/organization-types.model.js';
import { Organizations, initOrganizations } from './models/organizations.model.js';
import { OrganizationRoles, initOrganizationRoles } from './models/organization-roles.model.js';
import { OrganizationMembers, initOrganizationMembers } from './models/organization-members.model.js';
import { UploadedFiles, initUploadedFiles } from './models/uploaded-files.model.js';
import { ContentCategories, initContentCategories } from './models/content-categories.model.js';
import { ContentCategoryTranslations, initContentCategoryTranslations } from './models/content-category-translations.model.js';
import { LearningModules, initLearningModules } from './models/learning-modules.model.js';
import { LearningModuleTranslations, initLearningModuleTranslations } from './models/learning-module-translations.model.js';
import { Lessons, initLessons } from './models/lessons.model.js';
import { LessonTranslations, initLessonTranslations } from './models/lesson-translations.model.js';
import { LessonMedia, initLessonMedia } from './models/lesson-media.model.js';
import { LessonProgress, initLessonProgress } from './models/lesson-progress.model.js';
import { Quizzes, initQuizzes } from './models/quizzes.model.js';
import { QuizQuestions, initQuizQuestions } from './models/quiz-questions.model.js';
import { QuizQuestionTranslations, initQuizQuestionTranslations } from './models/quiz-question-translations.model.js';
import { QuizQuestionOptions, initQuizQuestionOptions } from './models/quiz-question-options.model.js';
import { QuizOptionTranslations, initQuizOptionTranslations } from './models/quiz-option-translations.model.js';
import { QuizAttempts, initQuizAttempts } from './models/quiz-attempts.model.js';
import { QuizAttemptAnswers, initQuizAttemptAnswers } from './models/quiz-attempt-answers.model.js';
import { KnowledgeSources, initKnowledgeSources } from './models/knowledge-sources.model.js';
import { KnowledgeSourceChunks, initKnowledgeSourceChunks } from './models/knowledge-source-chunks.model.js';
import { AiConversations, initAiConversations } from './models/ai-conversations.model.js';
import { AiMessages, initAiMessages } from './models/ai-messages.model.js';
import { AiMessageCitations, initAiMessageCitations } from './models/ai-message-citations.model.js';
import { DiscussionCategories, initDiscussionCategories } from './models/discussion-categories.model.js';
import { DiscussionCategoryTranslations, initDiscussionCategoryTranslations } from './models/discussion-category-translations.model.js';
import { DiscussionTopics, initDiscussionTopics } from './models/discussion-topics.model.js';
import { DiscussionTopicTranslations, initDiscussionTopicTranslations } from './models/discussion-topic-translations.model.js';
import { CommunityAliases, initCommunityAliases } from './models/community-aliases.model.js';
import { CommunityPosts, initCommunityPosts } from './models/community-posts.model.js';
import { CommunityComments, initCommunityComments } from './models/community-comments.model.js';
import { PostReactions, initPostReactions } from './models/post-reactions.model.js';
import { CommentReactions, initCommentReactions } from './models/comment-reactions.model.js';
import { ReportReasons, initReportReasons } from './models/report-reasons.model.js';
import { ReportReasonTranslations, initReportReasonTranslations } from './models/report-reason-translations.model.js';
import { CommunityReports, initCommunityReports } from './models/community-reports.model.js';
import { ModerationChecks, initModerationChecks } from './models/moderation-checks.model.js';
import { ModerationReviews, initModerationReviews } from './models/moderation-reviews.model.js';
import { ChallengeCategories, initChallengeCategories } from './models/challenge-categories.model.js';
import { ChallengeCategoryTranslations, initChallengeCategoryTranslations } from './models/challenge-category-translations.model.js';
import { ChallengeTemplates, initChallengeTemplates } from './models/challenge-templates.model.js';
import { ChallengeTemplateTranslations, initChallengeTemplateTranslations } from './models/challenge-template-translations.model.js';
import { ChallengeTasks, initChallengeTasks } from './models/challenge-tasks.model.js';
import { ChallengeTaskTranslations, initChallengeTaskTranslations } from './models/challenge-task-translations.model.js';
import { ChallengeRooms, initChallengeRooms } from './models/challenge-rooms.model.js';
import { ChallengeRoomMembers, initChallengeRoomMembers } from './models/challenge-room-members.model.js';
import { ChallengeMatchRequests, initChallengeMatchRequests } from './models/challenge-match-requests.model.js';
import { ChallengeRoomMessages, initChallengeRoomMessages } from './models/challenge-room-messages.model.js';
import { ChallengeContributions, initChallengeContributions } from './models/challenge-contributions.model.js';
import { ChallengeSubmissions, initChallengeSubmissions } from './models/challenge-submissions.model.js';
import { SubmissionContributors, initSubmissionContributors } from './models/submission-contributors.model.js';
import { ScoringCriteria, initScoringCriteria } from './models/scoring-criteria.model.js';
import { SubmissionScores, initSubmissionScores } from './models/submission-scores.model.js';
import { AchievementDefinitions, initAchievementDefinitions } from './models/achievement-definitions.model.js';
import { AchievementTranslations, initAchievementTranslations } from './models/achievement-translations.model.js';
import { UserAchievementAwards, initUserAchievementAwards } from './models/user-achievement-awards.model.js';
import { TeamAchievementAwards, initTeamAchievementAwards } from './models/team-achievement-awards.model.js';
import { ServiceCategories, initServiceCategories } from './models/service-categories.model.js';
import { ServiceCategoryTranslations, initServiceCategoryTranslations } from './models/service-category-translations.model.js';
import { ServiceProviders, initServiceProviders } from './models/service-providers.model.js';
import { ServiceProviderTranslations, initServiceProviderTranslations } from './models/service-provider-translations.model.js';
import { ServiceProviderCategories, initServiceProviderCategories } from './models/service-provider-categories.model.js';
import { ServiceLocations, initServiceLocations } from './models/service-locations.model.js';
import { ServiceLocationTranslations, initServiceLocationTranslations } from './models/service-location-translations.model.js';
import { ServiceContacts, initServiceContacts } from './models/service-contacts.model.js';
import { ServiceVerifications, initServiceVerifications } from './models/service-verifications.model.js';
import { Events, initEvents } from './models/events.model.js';
import { EventTranslations, initEventTranslations } from './models/event-translations.model.js';
import { EventLocations, initEventLocations } from './models/event-locations.model.js';
import { EventRegistrations, initEventRegistrations } from './models/event-registrations.model.js';
import { EventAttendance, initEventAttendance } from './models/event-attendance.model.js';
import { EventFeedback, initEventFeedback } from './models/event-feedback.model.js';
import { PartnershipApplications, initPartnershipApplications } from './models/partnership-applications.model.js';
import { Partnerships, initPartnerships } from './models/partnerships.model.js';
import { SubscriptionPlans, initSubscriptionPlans } from './models/subscription-plans.model.js';
import { Currencies, initCurrencies } from './models/currencies.model.js';
import { PlanPrices, initPlanPrices } from './models/plan-prices.model.js';
import { Subscriptions, initSubscriptions } from './models/subscriptions.model.js';
import { Invoices, initInvoices } from './models/invoices.model.js';
import { InvoiceItems, initInvoiceItems } from './models/invoice-items.model.js';
import { Payments, initPayments } from './models/payments.model.js';
import { Sponsorships, initSponsorships } from './models/sponsorships.model.js';
import { SponsorshipEvents, initSponsorshipEvents } from './models/sponsorship-events.model.js';
import { SponsorshipChallenges, initSponsorshipChallenges } from './models/sponsorship-challenges.model.js';
import { OfflinePacks, initOfflinePacks } from './models/offline-packs.model.js';
import { OfflinePackTranslations, initOfflinePackTranslations } from './models/offline-pack-translations.model.js';
import { OfflinePackLessons, initOfflinePackLessons } from './models/offline-pack-lessons.model.js';
import { Notifications, initNotifications } from './models/notifications.model.js';
import { AnalyticsEvents, initAnalyticsEvents } from './models/analytics-events.model.js';
import { AnalyticsEventAttributes, initAnalyticsEventAttributes } from './models/analytics-event-attributes.model.js';
import { AuditLogs, initAuditLogs } from './models/audit-logs.model.js';
import { HomepageBanners, initHomepageBanners } from './models/homepage-banners.model.js';
import { HomepageBannerTranslations, initHomepageBannerTranslations } from './models/homepage-banner-translations.model.js';
import { HomepageFeaturedLessons, initHomepageFeaturedLessons } from './models/homepage-featured-lessons.model.js';
import { LearningScenarios, initLearningScenarios } from './models/learning-scenarios.model.js';
import { ScenarioTranslations, initScenarioTranslations } from './models/scenario-translations.model.js';
import { ScenarioSteps, initScenarioSteps } from './models/scenario-steps.model.js';
import { ScenarioStepTranslations, initScenarioStepTranslations } from './models/scenario-step-translations.model.js';
import { ScenarioChoices, initScenarioChoices } from './models/scenario-choices.model.js';
import { ScenarioChoiceTranslations, initScenarioChoiceTranslations } from './models/scenario-choice-translations.model.js';
import { ScenarioAttempts, initScenarioAttempts } from './models/scenario-attempts.model.js';
import { ScenarioResponses, initScenarioResponses } from './models/scenario-responses.model.js';
import { UserSavedLessons, initUserSavedLessons } from './models/user-saved-lessons.model.js';
import { ModerationRules, initModerationRules } from './models/moderation-rules.model.js';
import { ModerationRuleTranslations, initModerationRuleTranslations } from './models/moderation-rule-translations.model.js';
import { ModerationRuleTerms, initModerationRuleTerms } from './models/moderation-rule-terms.model.js';
import { UserOfflinePackDownloads, initUserOfflinePackDownloads } from './models/user-offline-pack-downloads.model.js';
import { OfflineSyncLogs, initOfflineSyncLogs } from './models/offline-sync-logs.model.js';
import { OrganizationBranding, initOrganizationBranding } from './models/organization-branding.model.js';
import { OrganizationPrograms, initOrganizationPrograms } from './models/organization-programs.model.js';
import { OrganizationProgramTranslations, initOrganizationProgramTranslations } from './models/organization-program-translations.model.js';
import { ProgramEvents, initProgramEvents } from './models/program-events.model.js';
import { ProgramChallenges, initProgramChallenges } from './models/program-challenges.model.js';
import { ProgramParticipants, initProgramParticipants } from './models/program-participants.model.js';
import { OrganizationImpactReports, initOrganizationImpactReports } from './models/organization-impact-reports.model.js';
import { EventFacilitators, initEventFacilitators } from './models/event-facilitators.model.js';
import { EventMaterials, initEventMaterials } from './models/event-materials.model.js';
import { RevenueCategories, initRevenueCategories } from './models/revenue-categories.model.js';

export function initializeModels() {
  initLanguages(sequelize);
  initUsers(sequelize);
  initRoles(sequelize);
  initPermissions(sequelize);
  initRolePermissions(sequelize);
  initUserRoles(sequelize);
  initUserPreferences(sequelize);
  initOrganizationTypes(sequelize);
  initOrganizations(sequelize);
  initOrganizationRoles(sequelize);
  initOrganizationMembers(sequelize);
  initUploadedFiles(sequelize);
  initContentCategories(sequelize);
  initContentCategoryTranslations(sequelize);
  initLearningModules(sequelize);
  initLearningModuleTranslations(sequelize);
  initLessons(sequelize);
  initLessonTranslations(sequelize);
  initLessonMedia(sequelize);
  initLessonProgress(sequelize);
  initQuizzes(sequelize);
  initQuizQuestions(sequelize);
  initQuizQuestionTranslations(sequelize);
  initQuizQuestionOptions(sequelize);
  initQuizOptionTranslations(sequelize);
  initQuizAttempts(sequelize);
  initQuizAttemptAnswers(sequelize);
  initKnowledgeSources(sequelize);
  initKnowledgeSourceChunks(sequelize);
  initAiConversations(sequelize);
  initAiMessages(sequelize);
  initAiMessageCitations(sequelize);
  initDiscussionCategories(sequelize);
  initDiscussionCategoryTranslations(sequelize);
  initDiscussionTopics(sequelize);
  initDiscussionTopicTranslations(sequelize);
  initCommunityAliases(sequelize);
  initCommunityPosts(sequelize);
  initCommunityComments(sequelize);
  initPostReactions(sequelize);
  initCommentReactions(sequelize);
  initReportReasons(sequelize);
  initReportReasonTranslations(sequelize);
  initCommunityReports(sequelize);
  initModerationChecks(sequelize);
  initModerationReviews(sequelize);
  initChallengeCategories(sequelize);
  initChallengeCategoryTranslations(sequelize);
  initChallengeTemplates(sequelize);
  initChallengeTemplateTranslations(sequelize);
  initChallengeTasks(sequelize);
  initChallengeTaskTranslations(sequelize);
  initChallengeRooms(sequelize);
  initChallengeRoomMembers(sequelize);
  initChallengeMatchRequests(sequelize);
  initChallengeRoomMessages(sequelize);
  initChallengeContributions(sequelize);
  initChallengeSubmissions(sequelize);
  initSubmissionContributors(sequelize);
  initScoringCriteria(sequelize);
  initSubmissionScores(sequelize);
  initAchievementDefinitions(sequelize);
  initAchievementTranslations(sequelize);
  initUserAchievementAwards(sequelize);
  initTeamAchievementAwards(sequelize);
  initServiceCategories(sequelize);
  initServiceCategoryTranslations(sequelize);
  initServiceProviders(sequelize);
  initServiceProviderTranslations(sequelize);
  initServiceProviderCategories(sequelize);
  initServiceLocations(sequelize);
  initServiceLocationTranslations(sequelize);
  initServiceContacts(sequelize);
  initServiceVerifications(sequelize);
  initEvents(sequelize);
  initEventTranslations(sequelize);
  initEventLocations(sequelize);
  initEventRegistrations(sequelize);
  initEventAttendance(sequelize);
  initEventFeedback(sequelize);
  initPartnershipApplications(sequelize);
  initPartnerships(sequelize);
  initSubscriptionPlans(sequelize);
  initCurrencies(sequelize);
  initPlanPrices(sequelize);
  initSubscriptions(sequelize);
  initInvoices(sequelize);
  initInvoiceItems(sequelize);
  initPayments(sequelize);
  initSponsorships(sequelize);
  initSponsorshipEvents(sequelize);
  initSponsorshipChallenges(sequelize);
  initOfflinePacks(sequelize);
  initOfflinePackTranslations(sequelize);
  initOfflinePackLessons(sequelize);
  initNotifications(sequelize);
  initAnalyticsEvents(sequelize);
  initAnalyticsEventAttributes(sequelize);
  initAuditLogs(sequelize);
  initHomepageBanners(sequelize);
  initHomepageBannerTranslations(sequelize);
  initHomepageFeaturedLessons(sequelize);
  initLearningScenarios(sequelize);
  initScenarioTranslations(sequelize);
  initScenarioSteps(sequelize);
  initScenarioStepTranslations(sequelize);
  initScenarioChoices(sequelize);
  initScenarioChoiceTranslations(sequelize);
  initScenarioAttempts(sequelize);
  initScenarioResponses(sequelize);
  initUserSavedLessons(sequelize);
  initModerationRules(sequelize);
  initModerationRuleTranslations(sequelize);
  initModerationRuleTerms(sequelize);
  initUserOfflinePackDownloads(sequelize);
  initOfflineSyncLogs(sequelize);
  initOrganizationBranding(sequelize);
  initOrganizationPrograms(sequelize);
  initOrganizationProgramTranslations(sequelize);
  initProgramEvents(sequelize);
  initProgramChallenges(sequelize);
  initProgramParticipants(sequelize);
  initOrganizationImpactReports(sequelize);
  initEventFacilitators(sequelize);
  initEventMaterials(sequelize);
  initRevenueCategories(sequelize);

  return {
    Languages,
    Users,
    Roles,
    Permissions,
    RolePermissions,
    UserRoles,
    UserPreferences,
    OrganizationTypes,
    Organizations,
    OrganizationRoles,
    OrganizationMembers,
    UploadedFiles,
    ContentCategories,
    ContentCategoryTranslations,
    LearningModules,
    LearningModuleTranslations,
    Lessons,
    LessonTranslations,
    LessonMedia,
    LessonProgress,
    Quizzes,
    QuizQuestions,
    QuizQuestionTranslations,
    QuizQuestionOptions,
    QuizOptionTranslations,
    QuizAttempts,
    QuizAttemptAnswers,
    KnowledgeSources,
    KnowledgeSourceChunks,
    AiConversations,
    AiMessages,
    AiMessageCitations,
    DiscussionCategories,
    DiscussionCategoryTranslations,
    DiscussionTopics,
    DiscussionTopicTranslations,
    CommunityAliases,
    CommunityPosts,
    CommunityComments,
    PostReactions,
    CommentReactions,
    ReportReasons,
    ReportReasonTranslations,
    CommunityReports,
    ModerationChecks,
    ModerationReviews,
    ChallengeCategories,
    ChallengeCategoryTranslations,
    ChallengeTemplates,
    ChallengeTemplateTranslations,
    ChallengeTasks,
    ChallengeTaskTranslations,
    ChallengeRooms,
    ChallengeRoomMembers,
    ChallengeMatchRequests,
    ChallengeRoomMessages,
    ChallengeContributions,
    ChallengeSubmissions,
    SubmissionContributors,
    ScoringCriteria,
    SubmissionScores,
    AchievementDefinitions,
    AchievementTranslations,
    UserAchievementAwards,
    TeamAchievementAwards,
    ServiceCategories,
    ServiceCategoryTranslations,
    ServiceProviders,
    ServiceProviderTranslations,
    ServiceProviderCategories,
    ServiceLocations,
    ServiceLocationTranslations,
    ServiceContacts,
    ServiceVerifications,
    Events,
    EventTranslations,
    EventLocations,
    EventRegistrations,
    EventAttendance,
    EventFeedback,
    PartnershipApplications,
    Partnerships,
    SubscriptionPlans,
    Currencies,
    PlanPrices,
    Subscriptions,
    Invoices,
    InvoiceItems,
    Payments,
    Sponsorships,
    SponsorshipEvents,
    SponsorshipChallenges,
    OfflinePacks,
    OfflinePackTranslations,
    OfflinePackLessons,
    Notifications,
    AnalyticsEvents,
    AnalyticsEventAttributes,
    AuditLogs,
    HomepageBanners,
    HomepageBannerTranslations,
    HomepageFeaturedLessons,
    LearningScenarios,
    ScenarioTranslations,
    ScenarioSteps,
    ScenarioStepTranslations,
    ScenarioChoices,
    ScenarioChoiceTranslations,
    ScenarioAttempts,
    ScenarioResponses,
    UserSavedLessons,
    ModerationRules,
    ModerationRuleTranslations,
    ModerationRuleTerms,
    UserOfflinePackDownloads,
    OfflineSyncLogs,
    OrganizationBranding,
    OrganizationPrograms,
    OrganizationProgramTranslations,
    ProgramEvents,
    ProgramChallenges,
    ProgramParticipants,
    OrganizationImpactReports,
    EventFacilitators,
    EventMaterials,
    RevenueCategories,
  };
}

export const models = initializeModels();