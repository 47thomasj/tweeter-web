// Partially written by AI.
import type { StatusDto } from "tweeter-shared";
import type { Dao } from "./Dao";

export interface PostStatusQueueDao extends Dao<StatusDto, []> {}
