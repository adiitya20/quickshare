import { FileItem } from '../types/index.js';

/**
 * Merge incoming server file lists with existing client state so that
 * concurrent/stateless serverless polls never erase previously received files,
 * while still honoring explicit local deletions.
 */
export function mergeFileLists(
  existing: FileItem[],
  incoming: FileItem[],
  deletedIds: Set<string>
): FileItem[] {
  const byId = new Map<string, FileItem>();

  for (const f of existing) {
    if (!deletedIds.has(f.id)) {
      byId.set(f.id, f);
    }
  }

  for (const f of incoming) {
    if (!deletedIds.has(f.id)) {
      byId.set(f.id, f);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
