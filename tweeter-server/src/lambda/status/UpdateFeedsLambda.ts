// Partially written by AI.
import type { SQSBatchResponse, SQSEvent } from "aws-lambda";
import type { TweeterResponse } from "tweeter-shared";
import type { FeedItem } from "../../dao/FeedDao";
import { FeedService } from "../../services/FeedService";
import { handle } from "../BasicLambda";

type UpdateFeedsResponse = TweeterResponse & SQSBatchResponse;

export function handler(event: SQSEvent): Promise<UpdateFeedsResponse> {
  return handle<FeedService, SQSBatchResponse, UpdateFeedsResponse>(
    FeedService,
    async (feedService) => {
      for (const record of event.Records) {
        const item = JSON.parse(record.body) as FeedItem;
        await feedService.updateFeed(item);
      }

      return { batchItemFailures: [] };
    },
  );
}
