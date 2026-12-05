import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export class LocalFileStorageAdapter {
  constructor(directory = 'uploads') {
    this.directory = directory;
  }

  async upload(file) {
    await fs.mkdir(this.directory, { recursive: true });
    const safeName = `${crypto.randomUUID()}-${path.basename(file.originalName).replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
    await fs.writeFile(path.join(this.directory, safeName), file.buffer);
    return { storageKey: safeName, sizeBytes: file.buffer.length };
  }

  async remove(storageKey) {
    const safeKey = path.basename(storageKey);
    await fs.unlink(path.join(this.directory, safeKey)).catch(() => undefined);
  }
}
