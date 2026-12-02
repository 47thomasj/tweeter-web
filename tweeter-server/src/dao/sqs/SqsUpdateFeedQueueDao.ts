// Partially written by AI.
import {
  SendMessageBatchCommand,
  type SendMessageBatchRequestEntry,
} from "@aws-sdk/client-sqs";
import type { FeedItem } from "../FeedDao";
import type { UpdateFeedQueueDao } from "../UpdateFeedQueueDao";
import { performWithRetry } from "../../utils/performWithRetry";
import { SqsBatchRetryStrategy } from "./SqsBatchRetryStrategy";
import { SqsDao } from "./SqsDao";

export class SqsUpdateFeedQueueDao
  extends SqsDao<FeedItem>
  implements UpdateFeedQueueDao
{
  private static readonly maxBatchSize = 10;
  private static readonly maxBatchAttempts = 5;

  public async putBatchItems(items: readonly FeedItem[]): Promise<void> {
    for (
      let start = 0;
      start < items.length;
      start += SqsUpdateFeedQueueDao.maxBatchSize
    ) {
      await this.sendBatch(
        items.slice(start, start + SqsUpdateFeedQueueDao.maxBatchSize),
      );
    }
  }

  private async sendBatch(items: readonly FeedItem[]): Promise<void> {
    const entries: SendMessageBatchRequestEntry[] = items.map(
      (item, index) => ({
        Id: index.toString(),
        MessageBody: JSON.stringify(item),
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
