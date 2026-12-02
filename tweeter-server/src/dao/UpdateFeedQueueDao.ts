// Partially written by AI.
import type { Dao } from "./Dao";
import type { FeedItem } from "./FeedDao";

export interface UpdateFeedQueueDao extends Dao<FeedItem, []> {
  putBatchItems(items: readonly FeedItem[]): Promise<void>;
}
