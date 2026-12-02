// Partially written by AI.
import type { SQSBatchResponse, SQSEvent } from "aws-lambda";
import type { StatusDto, TweeterResponse } from "tweeter-shared";
import { handle } from "../BasicLambda";
import { StatusService } from "../../services/StatusService";

type PostUpdateFeedMessagesResponse = TweeterResponse & SQSBatchResponse;

export function handler(
  event: SQSEvent,
): Promise<PostUpdateFeedMessagesResponse> {
  return handle<
    StatusService,
    SQSBatchResponse,
    PostUpdateFeedMessagesResponse
  >(StatusService, async (statusService) => {
    for (const record of event.Records) {
      const status = JSON.parse(record.body) as StatusDto;
      await statusService.postUpdateFeedMessages(status);
    }

    return { batchItemFailures: [] };
  });
}
