import { contentService } from './content.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';

const canManage = (request) => request.user?.permissions?.includes(PERMISSIONS.CONTENT_MANAGE) === true;

export const contentController = {
  homepage: async (request, response) => sendSuccess(response, await contentService.homepage(request.query)),
  banners: async (request, response) => {
    const result = await contentService.listBanners({ ...request.query, public: !canManage(request) });
    return sendSuccess(response, result.data, result.meta);
  },
  banner: async (request, response) => sendSuccess(response, await contentService.getBanner(request.params.id, request.query.lang, !canManage(request))),
  createBanner: async (request, response) => sendSuccess(response, await contentService.createBanner(request.body, request.user.id), {}, 201),
  updateBanner: async (request, response) => sendSuccess(response, await contentService.updateBanner(request.params.id, request.body)),
  deleteBanner: async (request, response) => sendSuccess(response, await contentService.archiveBanner(request.params.id)),
  featured: async (request, response) => {
    const result = await contentService.listFeatured({ ...request.query, public: !canManage(request) });
    return sendSuccess(response, result.data, result.meta);
  },
  createFeatured: async (request, response) => sendSuccess(response, await contentService.createFeatured({
    ...request.body,
    publicOnly: !canManage(request),
  }, request.user.id), {}, 201),
  updateFeatured: async (request, response) => sendSuccess(response, await contentService.updateFeatured(request.params.id, request.body)),
  deleteFeatured: async (request, response) => sendSuccess(response, await contentService.removeFeatured(request.params.id)),
  categories: async (request, response) => {
    const result = await contentService.listCategories({
      ...request.query,
      includeInactive: canManage(request) && request.query.includeInactive === 'true',
    });
    return sendSuccess(response, result.data, result.meta);
  },
  category: async (request, response) => sendSuccess(response, await contentService.getCategory(request.params.id, request.query.lang, !canManage(request))),
  createCategory: async (request, response) => sendSuccess(response, await contentService.createCategory(request.body), {}, 201),
  updateCategory: async (request, response) => sendSuccess(response, await contentService.updateCategory(request.params.id, request.body)),
  deleteCategory: async (request, response) => sendSuccess(response, await contentService.deleteCategory(request.params.id)),
};
