// Partially written by AI.
import type { StatusDto } from "tweeter-shared";
import type { PostStatusQueueDao } from "../PostStatusQueueDao";
import { SqsDao } from "./SqsDao";

export class SqsPostStatusQueueDao
  extends SqsDao<StatusDto>
  implements PostStatusQueueDao {}
