// Partially written by AI.
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import type { StatusDto } from "tweeter-shared";
import type { PostStatusQueueDao } from "../PostStatusQueueDao";

export class SqsPostStatusQueueDao implements PostStatusQueueDao {
  public constructor(
    private readonly queueUrl: string,
    private readonly client = new SQSClient(),
  ) {
    if (queueUrl.trim().length === 0) {
      throw new Error("Post status queue URL is required");
    }
  }

  public async putItem(status: StatusDto): Promise<void> {
    await this.client.send(
      new SendMessageCommand({
        QueueUrl: this.queueUrl,
        MessageBody: JSON.stringify(status),
      }),
    );
  }
}
