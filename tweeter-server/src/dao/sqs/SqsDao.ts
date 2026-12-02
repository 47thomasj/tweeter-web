// Partially written by AI.
import {
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  SQSClient,
  type Message,
} from "@aws-sdk/client-sqs";
import type { Dao } from "../Dao";

export class SqsDao<T> implements Dao<T, []> {
  public constructor(
    protected readonly queueUrl: string,
    protected readonly client = new SQSClient(),
  ) {
    if (queueUrl.trim().length === 0) {
      throw new Error("Queue URL is required");
    }
  }

  public async putItem(item: T): Promise<void> {
    await this.client.send(
      new SendMessageCommand({
        QueueUrl: this.queueUrl,
        MessageBody: JSON.stringify(item),
      }),
    );
  }

  public async getItem(): Promise<T | undefined> {
    const message = await this.receiveItem();
    return message?.Body === undefined
      ? undefined
      : (JSON.parse(message.Body) as T);
  }

  public async deleteItem(): Promise<void> {
    const message = await this.receiveItem();
    if (message?.ReceiptHandle === undefined) {
      return;
    }

    await this.client.send(
      new DeleteMessageCommand({
        QueueUrl: this.queueUrl,
        ReceiptHandle: message.ReceiptHandle,
      }),
    );
  }

  private async receiveItem(): Promise<Message | undefined> {
    const output = await this.client.send(
      new ReceiveMessageCommand({
        QueueUrl: this.queueUrl,
        MaxNumberOfMessages: 1,
      }),
    );
    return output.Messages?.[0];
  }
}
