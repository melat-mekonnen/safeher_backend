export class AIProviderInterface {
  async generate() {
    throw new Error('AI provider implementation is not configured');
  }
}
