// Partially written by AI.

import type { StatusDto } from "tweeter-shared";
import type { DaoFactory } from "../dao/DaoFactory";
import type { FeedDao, FeedItem } from "../dao/FeedDao";
import type { StatusDao } from "../dao/StatusDao";
import { ClientError } from "./ClientError";
import {
  requireNonEmptyStrings,
  requirePositiveNumber,
  requireStatusDto,
} from "./RequestValidation";
import { Service } from "./Service";
import { SessionService } from "./SessionService";

export class FeedService implements Service {
  private readonly feedDao: FeedDao;
  private readonly sessionService: SessionService;
  private readonly statusDao: StatusDao;

  public constructor(daoFactory: DaoFactory) {
    this.feedDao = daoFactory.getFeedDao();
    this.sessionService = new SessionService(daoFactory);
    this.statusDao = daoFactory.getStatusDao();
  }

  public async loadMoreFeedItems(
    token: string,
    userAlias: string,
    pageSize: number,
    lastItem: StatusDto | null,
  ): Promise<[StatusDto[], boolean]> {
    await this.sessionService.validateSession(token);
    this.validatePageRequest(userAlias, pageSize, lastItem);

    const page = await this.feedDao.getPageOfFeedItems(
      userAlias,
      pageSize,
      lastItem === null
        ? undefined
        : {
            statusUserAlias: lastItem.user.alias,
            timestamp: lastItem.timestamp,
          },
    );
    const statuses = await this.statusDao.getBatchStatuses(
      page.items.map((item) => ({
        userAlias: item.statusUserAlias,
        timestamp: item.timestamp,
      })),
    );

    return [
      page.items.map((item, index) => {
        const status = statuses[index];
        if (status === undefined) {
          throw new Error(
            `Status '${item.statusUserAlias}:${item.timestamp}' referenced by a feed was not found`,
          );
        }

        return status;
      }),
      page.hasMore,
    ];
  }

  public async updateFeeds(items: readonly FeedItem[]): Promise<void> {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ClientError("Bad Request");
    }

    for (const item of items) {
      this.validateFeedItem(item);
    }
    await this.feedDao.putBatchFeedItems(items);
  }

  private validateFeedItem(item: FeedItem): void {
    if (typeof item !== "object" || item === null) {
      throw new ClientError("Bad Request");
    }

    requireNonEmptyStrings(item.feedUserAlias, item.statusUserAlias);
    requirePositiveNumber(item.timestamp);
    if (!Number.isInteger(item.timestamp)) {
      throw new ClientError("Bad Request");
    }
  }

  private validatePageRequest(
    userAlias: string,
    pageSize: number,
    lastItem: StatusDto | null,
  ): void {
    requireNonEmptyStrings(userAlias);
    requirePositiveNumber(pageSize);

    if (lastItem !== null) {
      requireStatusDto(lastItem);
    }
  }
}
