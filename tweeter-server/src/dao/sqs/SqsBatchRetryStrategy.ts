// Partially written by AI.
import type {
  SendMessageBatchCommandOutput,
  SendMessageBatchRequestEntry,
} from "@aws-sdk/client-sqs";
import type { RetryStrategy } from "../../utils/performWithRetry";

export class SqsBatchRetryStrategy
  implements RetryStrategy<SendMessageBatchCommandOutput>
{
  public constructor(
    private pendingEntries: SendMessageBatchRequestEntry[],
  ) {}

  public get entries(): SendMessageBatchRequestEntry[] {
    return this.pendingEntries;
  }

  public shouldRetry(output: SendMessageBatchCommandOutput): boolean {
    return (output.Failed?.length ?? 0) > 0;
  }

  public async prepareForRetry(
    output: SendMessageBatchCommandOutput,
    failedAttemptCount: number,
  ): Promise<void> {
    const failedIds = new Set(
      (output.Failed ?? []).map((failure) => failure.Id),
    );
    this.pendingEntries = this.pendingEntries.filter((entry) =>
      failedIds.has(entry.Id),
    );
    if (this.pendingEntries.length === 0) {
      throw this.createFailure(output);
    }

    const delayMilliseconds = 25 * 2 ** (failedAttemptCount - 1);
    await new Promise((resolve) => setTimeout(resolve, delayMilliseconds));
  }

  public createFailure(output: SendMessageBatchCommandOutput): Error {
    const details = (output.Failed ?? [])
      .map(
        (failure) =>
          `${failure.Id}:${failure.Code ?? "Unknown"}:${failure.Message ?? ""}`,
      )
      .join(", ");
    return new Error(`SQS did not send all update feed messages: ${details}`);
  }
}
