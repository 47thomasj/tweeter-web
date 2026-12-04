// Partially written by AI.
import {
  SendMessageBatchCommand,
  type SendMessageBatchRequestEntry,
} from "@aws-sdk/client-sqs";
import type { FeedItem } from "../FeedDao";
import type {
  FeedItemBatch,
  UpdateFeedQueueDao,
} from "../UpdateFeedQueueDao";
import { performWithRetry } from "../../utils/performWithRetry";
import { SqsBatchRetryStrategy } from "./SqsBatchRetryStrategy";
import { SqsDao } from "./SqsDao";

export class SqsUpdateFeedQueueDao
  extends SqsDao<FeedItemBatch>
  implements UpdateFeedQueueDao
{
  private static readonly maxFeedItemsPerMessage = 25;
  private static readonly maxMessagesPerRequest = 10;
  private static readonly maxBatchAttempts = 5;

  public async putBatchItems(items: readonly FeedItem[]): Promise<void> {
    const itemBatches: FeedItem[][] = [];
    for (
      let start = 0;
      start < items.length;
      start += SqsUpdateFeedQueueDao.maxFeedItemsPerMessage
    ) {
      itemBatches.push(
        items.slice(
          start,
          start + SqsUpdateFeedQueueDao.maxFeedItemsPerMessage,
        ),
      );
    }

    for (
      let start = 0;
      start < itemBatches.length;
      start += SqsUpdateFeedQueueDao.maxMessagesPerRequest
    ) {
      await this.sendBatch(
        itemBatches.slice(
          start,
          start + SqsUpdateFeedQueueDao.maxMessagesPerRequest,
        ),
      );
    }
  }

  private async sendBatch(
    itemBatches: readonly FeedItemBatch[],
  ): Promise<void> {
    const entries: SendMessageBatchRequestEntry[] = itemBatches.map(
      (itemBatch, index) => ({
        Id: index.toString(),
        MessageBody: JSON.stringify(itemBatch),
      }),
    );
    const retryStrategy = new SqsBatchRetryStrategy(entries);

    await performWithRetry(
      () =>
        this.client.send(
          new SendMessageBatchCommand({
            QueueUrl: this.queueUrl,
            Entries: retryStrategy.entries,
          }),
        ),
      retryStrategy,
      SqsUpdateFeedQueueDao.maxBatchAttempts,
    );
  }
}
