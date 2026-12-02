// Partially written by AI.
import type { FeedItem } from "./FeedDao";

export interface UpdateFeedQueueDao {
  putBatchItems(items: readonly FeedItem[]): Promise<void>;
}
