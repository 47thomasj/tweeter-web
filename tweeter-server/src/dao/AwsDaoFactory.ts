// Partially written by AI.
import type { AuthDao } from "./AuthDao";
import type { DaoFactory } from "./DaoFactory";
import type { FeedDao } from "./FeedDao";
import type { FollowDao } from "./FollowDao";
import type { ImageDao } from "./ImageDao";
import type { PostStatusQueueDao } from "./PostStatusQueueDao";
import type { SessionDao } from "./SessionDao";
import type { StatusDao } from "./StatusDao";
import type { UpdateFeedQueueDao } from "./UpdateFeedQueueDao";
import type { UserDao } from "./UserDao";
import { DynamoAuthDao } from "./dynamo/DynamoAuthDao";
import { DynamoFeedDao } from "./dynamo/DynamoFeedDao";
import { DynamoFollowDao } from "./dynamo/DynamoFollowDao";
import { DynamoSessionDao } from "./dynamo/DynamoSessionDao";
import { DynamoStatusDao } from "./dynamo/DynamoStatusDao";
import { DynamoUserDao } from "./dynamo/DynamoUserDao";
import { S3Dao } from "./s3/S3Dao";
import { SqsPostStatusQueueDao } from "./sqs/SqsPostStatusQueueDao";
import { SqsUpdateFeedQueueDao } from "./sqs/SqsUpdateFeedQueueDao";

export class AwsDaoFactory implements DaoFactory {
  private readonly authDao: AuthDao;
  private readonly feedDao: FeedDao;
  private readonly followDao: FollowDao;
  private readonly imageDao: ImageDao;
  private readonly postStatusQueueDao: PostStatusQueueDao;
  private readonly sessionDao: SessionDao;
  private readonly statusDao: StatusDao;
  private readonly updateFeedQueueDao: UpdateFeedQueueDao;
  private readonly userDao: UserDao;

  public constructor(
    userTableName = "users",
    followTableName = "follows",
    followIndexName = "follows_index",
    statusTableName = "statuses",
    feedTableName = "feed",
    authTableName = "auth",
    sessionsTableName = "sessions",
    postStatusQueueUrl = AwsDaoFactory.requireEnvironmentVariable(
      "POST_STATUS_QUEUE_URL",
    ),
    updateFeedQueueUrl = AwsDaoFactory.requireEnvironmentVariable(
      "UPDATE_FEED_QUEUE_URL",
    ),
  ) {
    this.authDao = new DynamoAuthDao(authTableName);
    this.sessionDao = new DynamoSessionDao(sessionsTableName);
    this.userDao = new DynamoUserDao(userTableName);
    this.followDao = new DynamoFollowDao(followTableName, followIndexName);
    this.statusDao = new DynamoStatusDao(statusTableName);
    this.feedDao = new DynamoFeedDao(feedTableName);
    this.imageDao = new S3Dao();
    this.postStatusQueueDao = new SqsPostStatusQueueDao(postStatusQueueUrl);
    this.updateFeedQueueDao = new SqsUpdateFeedQueueDao(updateFeedQueueUrl);
  }

  public getAuthDao(): AuthDao {
    return this.authDao;
  }

  public getFeedDao(): FeedDao {
    return this.feedDao;
  }

  public getFollowDao(): FollowDao {
    return this.followDao;
  }

  public getImageDao(): ImageDao {
    return this.imageDao;
  }

  public getPostStatusQueueDao(): PostStatusQueueDao {
    return this.postStatusQueueDao;
  }

  public getSessionDao(): SessionDao {
    return this.sessionDao;
  }

  public getStatusDao(): StatusDao {
    return this.statusDao;
  }

  public getUpdateFeedQueueDao(): UpdateFeedQueueDao {
    return this.updateFeedQueueDao;
  }

  public getUserDao(): UserDao {
    return this.userDao;
  }

  private static requireEnvironmentVariable(name: string): string {
    const value = process.env[name];
    if (value === undefined || value.trim().length === 0) {
      throw new Error(`Missing environment variable '${name}'`);
    }
    return value;
  }
}
