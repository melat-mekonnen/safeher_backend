export class FileStorageInterface {
  async upload() {
    throw new Error('File storage adapter is not configured');
  }
  async remove() {
    throw new Error('File storage adapter is not configured');
  }
}
