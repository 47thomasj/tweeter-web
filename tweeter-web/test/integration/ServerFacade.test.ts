/** @jest-environment node */ // Partially written by AI.

import {
  LoginRequest,
  PagedStatusItemRequest,
  PagedUserItemRequest,
  RegisterRequest,
  StatusDto,
  Type,
  UserDto,
} from "tweeter-shared";
import { llmasServer } from "../../src/llmas/server_fascade";
import { ServerFacade } from "../../src/model/ServerFacade";

const USER: UserDto = {
  firstName: "Ada",
  lastName: "Lovelace",
  alias: "@ada",
  imageUrl: "https://example.com/ada.png",
};

const SELECTED_USER: UserDto = {
  firstName: "Grace",
  lastName: "Hopper",
  alias: "@grace",
  imageUrl: "https://example.com/grace.png",
};

const STATUS: StatusDto = {
  post: "Hello, world!",
  user: USER,
  timestamp: 1_700_000_000_000,
  segments: [
    {
      text: "Hello, world!",
      startPosition: 0,
      endPosition: 13,
      type: Type.text,
    },
  ],
};

const AUTH_TOKEN = {
  token: "session-token",
  timestamp: 1_700_000_000_001,
};

const SUCCESS = {
  success: true,
  message: null,
};

const loginRequest: LoginRequest = {
  alias: USER.alias,
  password: "password",
};

const registerRequest: RegisterRequest = {
  ...loginRequest,
  firstName: USER.firstName,
  lastName: USER.lastName,
  userImageBytes: "aW1hZ2U=",
  imageFileExtension: "png",
};

const pagedUserRequest: PagedUserItemRequest = {
  token: AUTH_TOKEN.token,
  userAlias: USER.alias,
  pageSize: 10,
  lastItem: null,
};

const pagedStatusRequest: PagedStatusItemRequest = {
  token: AUTH_TOKEN.token,
  userAlias: USER.alias,
  pageSize: 10,
  lastItem: null,
};

describe("ServerFacade LLMAS operations", () => {
  const facade = new ServerFacade();
  const generateMock = jest.spyOn(llmasServer, "generate");

  beforeEach(() => {
    generateMock.mockReset();
  });

  afterAll(() => {
    generateMock.mockRestore();
  });

  function expectOperation(schemaFile: string, input: unknown): void {
    expect(generateMock).toHaveBeenCalledTimes(1);
    const [schema, actualInput] = generateMock.mock.calls[0];
    expect(schema).toBeInstanceOf(URL);
    expect(schema.toString()).toContain(`/schema/${schemaFile}.yaml`);
    expect(actualInput).toEqual(input);
  }

  it("logs in and converts the validated auth response", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      user: USER,
      authToken: AUTH_TOKEN,
    });

    const [user, authToken] = await facade.login(loginRequest);

    expect(user.dto).toEqual(USER);
    expect(authToken.dto).toEqual(AUTH_TOKEN);
    expectOperation("login", loginRequest);
  });

  it("registers and converts the validated auth response", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      user: USER,
      authToken: AUTH_TOKEN,
    });

    const [user, authToken] = await facade.register(registerRequest);

    expect(user.dto).toEqual(USER);
    expect(authToken.dto).toEqual(AUTH_TOKEN);
    expectOperation("register", registerRequest);
  });

  it("logs out through its operation schema", async () => {
    const request = { token: AUTH_TOKEN.token };
    generateMock.mockResolvedValueOnce(SUCCESS);

    await expect(facade.logout(request)).resolves.toBeUndefined();
    expectOperation("logout", request);
  });

  it("loads and converts a page of followees", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      items: [SELECTED_USER],
      hasMore: true,
    });

    const [users, hasMore] =
      await facade.getMoreFollowees(pagedUserRequest);

    expect(users.map((user) => user.dto)).toEqual([SELECTED_USER]);
    expect(hasMore).toBe(true);
    expectOperation("get_followees", pagedUserRequest);
  });

  it("loads and converts a page of followers", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      items: [SELECTED_USER],
      hasMore: false,
    });

    const [users, hasMore] =
      await facade.getMoreFollowers(pagedUserRequest);

    expect(users.map((user) => user.dto)).toEqual([SELECTED_USER]);
    expect(hasMore).toBe(false);
    expectOperation("get_followers", pagedUserRequest);
  });

  it("loads and converts a feed page", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      items: [STATUS],
      hasMore: true,
    });

    const [statuses, hasMore] =
      await facade.loadMoreFeedItems(pagedStatusRequest);

    expect(statuses.map((status) => status.dto)).toEqual([STATUS]);
    expect(hasMore).toBe(true);
    expectOperation("get_feed_items", pagedStatusRequest);
  });

  it("loads and converts a story page", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      items: [STATUS],
      hasMore: false,
    });

    const [statuses, hasMore] =
      await facade.loadMoreStoryItems(pagedStatusRequest);

    expect(statuses.map((status) => status.dto)).toEqual([STATUS]);
    expect(hasMore).toBe(false);
    expectOperation("get_story_items", pagedStatusRequest);
  });

  it("posts a status through its operation schema", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      status: STATUS,
    };
    generateMock.mockResolvedValueOnce(SUCCESS);

    await expect(facade.postStatus(request)).resolves.toBeUndefined();
    expectOperation("post_status", request);
  });

  it("gets and converts a user", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      alias: SELECTED_USER.alias,
    };
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      user: SELECTED_USER,
    });

    const user = await facade.getUser(request);

    expect(user?.dto).toEqual(SELECTED_USER);
    expectOperation("get_user", request);
  });

  it("gets follower status", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      user: USER,
      selectedUser: SELECTED_USER,
    };
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      isFollower: true,
    });

    await expect(facade.getIsFollowerStatus(request)).resolves.toBe(true);
    expectOperation("get_is_follower_status", request);
  });

  it("gets a followee count", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      user: USER,
    };
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      followeeCount: 3,
    });

    await expect(facade.getFolloweeCount(request)).resolves.toBe(3);
    expectOperation("get_followee_count", request);
  });

  it("gets a follower count", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      user: USER,
    };
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      followerCount: 4,
    });

    await expect(facade.getFollowerCount(request)).resolves.toBe(4);
    expectOperation("get_follower_count", request);
  });

  it("follows a user and returns the selected user's counts", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      userToFollow: SELECTED_USER,
    };
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      followerCount: 5,
      followeeCount: 6,
    });

    await expect(facade.follow(request)).resolves.toEqual([5, 6]);
    expectOperation("follow", request);
  });

  it("unfollows a user and returns the selected user's counts", async () => {
    const request = {
      token: AUTH_TOKEN.token,
      userToUnfollow: SELECTED_USER,
    };
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      followerCount: 4,
      followeeCount: 6,
    });

    await expect(facade.unfollow(request)).resolves.toEqual([4, 6]);
    expectOperation("unfollow", request);
  });

  it("preserves a null result for a missing user", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      user: null,
    });

    await expect(
      facade.getUser({
        token: AUTH_TOKEN.token,
        alias: "@missing",
      }),
    ).resolves.toBeNull();
  });

  it("rejects a malformed auth response", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      user: { ...USER, alias: "" },
      authToken: AUTH_TOKEN,
    });

    await expect(facade.login(loginRequest)).rejects.toThrow("Invalid login");
  });

  it("rejects a malformed user page", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      items: [{ ...USER, imageUrl: null }],
      hasMore: false,
    });

    await expect(
      facade.getMoreFollowers(pagedUserRequest),
    ).rejects.toThrow("LLMAS returned an invalid followers page.");
  });

  it("rejects a malformed status page", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      items: [{ ...STATUS, timestamp: -1 }],
      hasMore: false,
    });

    await expect(
      facade.loadMoreStoryItems(pagedStatusRequest),
    ).rejects.toThrow("LLMAS returned an invalid story items page.");
  });

  it("rejects malformed scalar responses", async () => {
    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      followerCount: -1,
    });
    await expect(
      facade.getFollowerCount({
        token: AUTH_TOKEN.token,
        user: USER,
      }),
    ).rejects.toThrow("LLMAS returned an invalid follower count.");

    generateMock.mockResolvedValueOnce({
      ...SUCCESS,
      isFollower: "yes",
    });
    await expect(
      facade.getIsFollowerStatus({
        token: AUTH_TOKEN.token,
        user: USER,
        selectedUser: SELECTED_USER,
      }),
    ).rejects.toThrow("LLMAS returned an invalid follower status response.");
  });

  it("rejects a response without a successful envelope", async () => {
    generateMock.mockResolvedValueOnce({
      success: false,
      message: "Operation rejected",
    });

    await expect(
      facade.logout({ token: AUTH_TOKEN.token }),
    ).rejects.toThrow("Operation rejected");
  });
});
