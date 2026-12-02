// Partially written by AI.
import {
  SendMessageBatchCommand,
  SQSClient,
  type BatchResultErrorEntry,
  type SendMessageBatchRequestEntry,
} from "@aws-sdk/client-sqs";
import type { FeedItem } from "../FeedDao";
import type { UpdateFeedQueueDao } from "../UpdateFeedQueueDao";

export class SqsUpdateFeedQueueDao implements UpdateFeedQueueDao {
  private static readonly maxBatchSize = 10;
  private static readonly maxBatchAttempts = 5;

  public constructor(
    private readonly queueUrl: string,
    private readonly client = new SQSClient(),
  ) {
    if (queueUrl.trim().length === 0) {
      throw new Error("Update feed queue URL is required");
    }
  }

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
    let pendingEntries: SendMessageBatchRequestEntry[] = items.map(
      (item, index) => ({
        Id: index.toString(),
        MessageBody: JSON.stringify(item),
      }),
    );
    let failures: BatchResultErrorEntry[] = [];

    for (
      let attempt = 0;
      attempt < SqsUpdateFeedQueueDao.maxBatchAttempts;
      attempt += 1
    ) {
      const output = await this.client.send(
        new SendMessageBatchCommand({
          QueueUrl: this.queueUrl,
          Entries: pendingEntries,
        }),
      );
      failures = output.Failed ?? [];
      if (failures.length === 0) {
        return;
      }

      const failedIds = new Set(failures.map((failure) => failure.Id));
      pendingEntries = pendingEntries.filter((entry) =>
        failedIds.has(entry.Id),
      );
      if (pendingEntries.length === 0) {
        break;
      }

      if (attempt + 1 < SqsUpdateFeedQueueDao.maxBatchAttempts) {
        await this.waitBeforeBatchRetry(attempt);
      }
    }

    const details = failures
      .map(
        (failure) =>
          `${failure.Id}:${failure.Code ?? "Unknown"}:${failure.Message ?? ""}`,
      )
      .join(", ");
    throw new Error(`SQS did not send all update feed messages: ${details}`);
  }

  private async waitBeforeBatchRetry(attempt: number): Promise<void> {
    const delayMilliseconds = 25 * 2 ** attempt;
    await new Promise((resolve) => setTimeout(resolve, delayMilliseconds));
  }
}
