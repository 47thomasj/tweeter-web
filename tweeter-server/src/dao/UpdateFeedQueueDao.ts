// Partially written by AI.
import type { Dao } from "./Dao";
import type { FeedItem } from "./FeedDao";

export type FeedItemBatch = readonly FeedItem[];

export interface UpdateFeedQueueDao extends Dao<FeedItemBatch, []> {
  putBatchItems(items: readonly FeedItem[]): Promise<void>;
}
