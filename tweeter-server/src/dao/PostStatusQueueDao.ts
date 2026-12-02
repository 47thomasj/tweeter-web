// Partially written by AI.
import type { StatusDto } from "tweeter-shared";

export interface PostStatusQueueDao {
  putItem(status: StatusDto): Promise<void>;
}
