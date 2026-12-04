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
        const parsedBody = JSON.parse(record.body) as
          | FeedItem
          | FeedItem[];
        const items = Array.isArray(parsedBody) ? parsedBody : [parsedBody];
        await feedService.updateFeeds(items);
      }

      return { batchItemFailures: [] };
    },
  );
}
