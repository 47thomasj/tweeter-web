// Partially written by AI.
import type { SQSBatchResponse, SQSEvent } from "aws-lambda";
import type { StatusDto } from "tweeter-shared";
import { AwsDaoFactory } from "../../dao/AwsDaoFactory";
import { StatusService } from "../../services/StatusService";

const statusService = new StatusService(new AwsDaoFactory());

export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {
  const batchItemFailures: SQSBatchResponse["batchItemFailures"] = [];

  for (const record of event.Records) {
    try {
      const status = JSON.parse(record.body) as StatusDto;
      await statusService.postUpdateFeedMessages(status);
    } catch (error) {
      console.error(
        `Could not create update feed messages for SQS record '${record.messageId}'`,
        error,
      );
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures };
}
