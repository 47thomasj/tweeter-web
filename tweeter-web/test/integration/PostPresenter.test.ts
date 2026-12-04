/** @jest-environment node */ // Partially written by AI.

import {
  instance,
  mock,
  verify,
  when,
} from "@typestrong/ts-mockito";
import { Status, type UserDto } from "tweeter-shared";
import { AuthService } from "../../src/model/service/AuthService";
import { StatusService } from "../../src/model/service/StatusService";
import {
  PostPresenter,
  type PostView,
} from "../../src/presenter/PostPresenter";
import { DynamoTestHarness } from "./DynamoTestHarness";
import { INTEGRATION_PASSWORD } from "./ServerFacade.test-utils";

jest.setTimeout(60_000);

describe("PostPresenter.submitPost", () => {
  let harness: DynamoTestHarness;
  let persistedUser: UserDto;

  beforeAll(async () => {
    harness = await DynamoTestHarness.create("post-presenter");
    persistedUser = harness.makeUser("poster");
    await harness.seedUser(persistedUser);
    await harness.seedCredentials(
      persistedUser.alias,
      INTEGRATION_PASSWORD,
    );
  });

  afterAll(async () => {
    if (harness) {
      await harness.cleanup();
    }
  });

  it("appends a posted status to the logged-in user's story", async () => {
    const authService = new AuthService();
    const [loggedInUser, authToken] = await authService.login(
      persistedUser.alias,
      INTEGRATION_PASSWORD,
    );
    harness.trackSession(authToken.token, loggedInUser.alias);

    const mockPostView = mock<PostView>();
    when(
      mockPostView.displayInfoMessage("Posting status...", 0),
    ).thenReturn("posting-status-message");
    const postPresenter = new PostPresenter(
      instance(mockPostView),
      authToken,
    );

    const timestamp = Date.now();
    const post = `Post presenter integration status ${timestamp}`;
    harness.trackApiStatus(loggedInUser.alias, timestamp);

    const dateNowSpy = jest
      .spyOn(Date, "now")
      .mockReturnValue(timestamp);
    try {
      await postPresenter.submitPost(post, loggedInUser);
    } finally {
      dateNowSpy.mockRestore();
    }

    verify(
      mockPostView.displayInfoMessage(
        "Status posted!",
        2000,
      ),
    ).once();

    const statusService = new StatusService();
    const [storyItems] = await statusService.loadMoreStoryItems(
      authToken,
      loggedInUser.alias,
      10,
      null,
    );
    const appendedStatus = storyItems.find(
      (status) => status.timestamp === timestamp,
    );

    expect(appendedStatus).toBeDefined();
    expect(appendedStatus!.dto).toEqual(
      new Status(post, loggedInUser, timestamp).dto,
    );
  });
});
