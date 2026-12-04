// Partially written by AI.

import {
  AuthToken,
  AuthTokenDto,
  FollowRequest,
  GetFollowCountRequest,
  GetIsFollowerStatusRequest,
  GetUserRequest,
  LoginRequest,
  LogoutRequest,
  PagedStatusItemRequest,
  PagedUserItemRequest,
  PostSegment,
  PostSegmentDto,
  PostStatusRequest,
  RegisterRequest,
  Status,
  StatusDto,
  Type,
  UnfollowRequest,
  User,
  UserDto,
} from "tweeter-shared";
import { isPlainObject } from "../llmas/is_plain_object";
import { llmasServer } from "../llmas/server_fascade";
import { llmasSchemas } from "../llmas/vite_environment";

type SuccessfulResponse = Record<string, unknown> & {
  readonly success: true;
  readonly message: null;
};

export class ServerFacade {
  private async makePaginatedServerRequest<
    Request,
    Dto,
    Item,
  >(
    request: Request,
    schema: URL,
    isDto: (value: unknown) => value is Dto,
    deserialize: (dto: Dto) => Item,
    itemDescriptor: string,
  ): Promise<[Item[], boolean]> {
    const result = await llmasServer.generate(schema, request);
    const response = requireSuccessfulResponse(result, `${itemDescriptor} page`);

    if (response.items === null) {
      throw new Error(`No ${itemDescriptor} found`);
    }
    if (
      !Array.isArray(response.items) ||
      !response.items.every(isDto) ||
      typeof response.hasMore !== "boolean"
    ) {
      throw new Error(`LLMAS returned an invalid ${itemDescriptor} page.`);
    }

    return [response.items.map(deserialize), response.hasMore];
  }

  private async makeAuthServerRequest<Request extends LoginRequest>(
    request: Request,
    schema: URL,
    actionDescriptor: string,
  ): Promise<[User, AuthToken]> {
    const result = await llmasServer.generate(schema, request);
    const response = requireSuccessfulResponse(
      result,
      `${actionDescriptor} response`,
    );

    if (!isUserDto(response.user) || !isAuthTokenDto(response.authToken)) {
      throw new Error(`Invalid ${actionDescriptor}`);
    }

    return [
      deserializeUser(response.user),
      new AuthToken(response.authToken.token, response.authToken.timestamp),
    ];
  }

  private async makeVoidServerRequest(
    request: unknown,
    schema: URL,
    responseDescriptor: string,
  ): Promise<void> {
    const result = await llmasServer.generate(schema, request);
    requireSuccessfulResponse(result, responseDescriptor);
  }

  public async login(request: LoginRequest): Promise<[User, AuthToken]> {
    return this.makeAuthServerRequest(request, llmasSchemas.login, "login");
  }

  public async register(
    request: RegisterRequest,
  ): Promise<[User, AuthToken]> {
    return this.makeAuthServerRequest(
      request,
      llmasSchemas.register,
      "registration",
    );
  }

  public async logout(request: LogoutRequest): Promise<void> {
    await this.makeVoidServerRequest(
      request,
      llmasSchemas.logout,
      "logout response",
    );
  }

  public async getMoreFollowees(
    request: PagedUserItemRequest,
  ): Promise<[User[], boolean]> {
    return this.makePaginatedServerRequest(
      request,
      llmasSchemas.followees,
      isUserDto,
      deserializeUser,
      "followees",
    );
  }

  public async getMoreFollowers(
    request: PagedUserItemRequest,
  ): Promise<[User[], boolean]> {
    return this.makePaginatedServerRequest(
      request,
      llmasSchemas.followers,
      isUserDto,
      deserializeUser,
      "followers",
    );
  }

  public async loadMoreFeedItems(
    request: PagedStatusItemRequest,
  ): Promise<[Status[], boolean]> {
    return this.makePaginatedServerRequest(
      request,
      llmasSchemas.feedItems,
      isStatusDto,
      deserializeStatus,
      "feed items",
    );
  }

  public async loadMoreStoryItems(
    request: PagedStatusItemRequest,
  ): Promise<[Status[], boolean]> {
    return this.makePaginatedServerRequest(
      request,
      llmasSchemas.storyItems,
      isStatusDto,
      deserializeStatus,
      "story items",
    );
  }

  public async postStatus(
    request: PostStatusRequest,
  ): Promise<void> {
    await this.makeVoidServerRequest(
      request,
      llmasSchemas.postStatus,
      "post status response",
    );
  }

  public async getUser(request: GetUserRequest): Promise<User | null> {
    const result = await llmasServer.generate(llmasSchemas.getUser, request);
    const response = requireSuccessfulResponse(result, "user response");

    if (response.user === null) {
      return null;
    }
    if (!isUserDto(response.user)) {
      throw new Error("LLMAS returned an invalid user response.");
    }
    return deserializeUser(response.user);
  }

  public async getIsFollowerStatus(
    request: GetIsFollowerStatusRequest,
  ): Promise<boolean> {
    const result = await llmasServer.generate(
      llmasSchemas.getIsFollowerStatus,
      request,
    );
    const response = requireSuccessfulResponse(
      result,
      "follower status response",
    );
    if (typeof response.isFollower !== "boolean") {
      throw new Error("LLMAS returned an invalid follower status response.");
    }
    return response.isFollower;
  }

  public async getFolloweeCount(
    request: GetFollowCountRequest,
  ): Promise<number> {
    const result = await llmasServer.generate(
      llmasSchemas.getFolloweeCount,
      request,
    );
    const response = requireSuccessfulResponse(
      result,
      "followee count response",
    );
    return requireCount(response.followeeCount, "followee");
  }

  public async getFollowerCount(
    request: GetFollowCountRequest,
  ): Promise<number> {
    const result = await llmasServer.generate(
      llmasSchemas.getFollowerCount,
      request,
    );
    const response = requireSuccessfulResponse(
      result,
      "follower count response",
    );
    return requireCount(response.followerCount, "follower");
  }

  public async follow(
    request: FollowRequest,
  ): Promise<[followerCount: number, followeeCount: number]> {
    return this.makeFollowActionRequest(request, llmasSchemas.follow, "follow");
  }

  public async unfollow(
    request: UnfollowRequest,
  ): Promise<[followerCount: number, followeeCount: number]> {
    return this.makeFollowActionRequest(
      request,
      llmasSchemas.unfollow,
      "unfollow",
    );
  }

  private async makeFollowActionRequest(
    request: FollowRequest | UnfollowRequest,
    schema: URL,
    actionDescriptor: string,
  ): Promise<[followerCount: number, followeeCount: number]> {
    const result = await llmasServer.generate(schema, request);
    const response = requireSuccessfulResponse(
      result,
      `${actionDescriptor} response`,
    );
    return [
      requireCount(response.followerCount, "follower"),
      requireCount(response.followeeCount, "followee"),
    ];
  }
}

function requireSuccessfulResponse(
  result: unknown,
  responseDescriptor: string,
): SuccessfulResponse {
  if (!isPlainObject(result)) {
    throw new Error(`LLMAS returned an invalid ${responseDescriptor}.`);
  }
  if (result.success !== true) {
    if (typeof result.message === "string" && result.message.length > 0) {
      throw new Error(result.message);
    }
    throw new Error(`LLMAS returned an invalid ${responseDescriptor}.`);
  }
  if (result.message !== null) {
    throw new Error(`LLMAS returned an invalid ${responseDescriptor}.`);
  }
  if (!isSuccessfulResponse(result)) {
    throw new Error(`LLMAS returned an invalid ${responseDescriptor}.`);
  }
  return result;
}

function isSuccessfulResponse(
  value: Record<string, unknown>,
): value is SuccessfulResponse {
  return value.success === true && value.message === null;
}

function isUserDto(value: unknown): value is UserDto {
  return (
    isPlainObject(value) &&
    isNonEmptyString(value.firstName) &&
    isNonEmptyString(value.lastName) &&
    isNonEmptyString(value.alias) &&
    isNonEmptyString(value.imageUrl)
  );
}

function isAuthTokenDto(value: unknown): value is AuthTokenDto {
  return (
    isPlainObject(value) &&
    isNonEmptyString(value.token) &&
    isPositiveInteger(value.timestamp)
  );
}

function isStatusDto(value: unknown): value is StatusDto {
  if (!isPlainObject(value)) {
    return false;
  }

  const { post, segments, timestamp, user } = value;
  return (
    isNonEmptyString(post) &&
    post.trim().length > 0 &&
    isUserDto(user) &&
    isPositiveInteger(timestamp) &&
    Array.isArray(segments) &&
    segments.length > 0 &&
    segments.every((segment) => isPostSegmentDto(segment, post.length))
  );
}

function isPostSegmentDto(
  value: unknown,
  postLength: number,
): value is PostSegmentDto {
  if (!isPlainObject(value)) {
    return false;
  }

  const { endPosition, startPosition, text, type } = value;
  return (
    isNonEmptyString(text) &&
    isNonNegativeInteger(startPosition) &&
    isNonNegativeInteger(endPosition) &&
    endPosition >= startPosition &&
    endPosition <= postLength &&
    isSegmentType(type)
  );
}

function isSegmentType(value: unknown): value is Type {
  return (
    value === Type.text ||
    value === Type.alias ||
    value === Type.url ||
    value === Type.newline
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function deserializeUser(dto: UserDto): User {
  return new User(dto.firstName, dto.lastName, dto.alias, dto.imageUrl);
}

function deserializeStatus(dto: StatusDto): Status {
  return new Status(
    dto.post,
    deserializeUser(dto.user),
    dto.timestamp,
    dto.segments.map(
      (segment) =>
        new PostSegment(
          segment.text,
          segment.startPosition,
          segment.endPosition,
          segment.type,
        ),
    ),
  );
}

function requireCount(value: unknown, countDescriptor: string): number {
  if (!isNonNegativeInteger(value)) {
    throw new Error(`LLMAS returned an invalid ${countDescriptor} count.`);
  }
  return value;
}
