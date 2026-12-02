// Partially written by AI.

import type {
  PagedStatusItemRequest,
  PagedStatusItemResponse,
} from "tweeter-shared";
import { FeedService } from "../../services/FeedService";
import { handle } from "../BasicLambda";

/**
 * Handles requests sent to the API Gateway route `POST /feed-items`.
 */
export function handler(
  request: PagedStatusItemRequest,
): Promise<PagedStatusItemResponse> {
  return handle(FeedService, async (feedService) => {
    const [items, hasMore] = await feedService.loadMoreFeedItems(
      request.token,
      request.userAlias,
      request.pageSize,
      request.lastItem,
    );

    return { items, hasMore };
  });
}
