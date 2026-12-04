/** @jest-environment node */ // Partially written by AI.

import { AuthToken, User } from "tweeter-shared";
import { llmasServer } from "../../src/llmas/server_fascade";
import {
  PostPresenter,
  PostView,
} from "../../src/presenter/PostPresenter";

describe("PostPresenter LLMAS integration", () => {
  const user = new User(
    "Ada",
    "Lovelace",
    "@ada",
    "https://example.com/ada.png",
  );
  const authToken = new AuthToken("session-token", 1_700_000_000_000);
  const generateMock = jest.spyOn(llmasServer, "generate");

  beforeEach(() => {
    generateMock.mockReset();
  });

  afterAll(() => {
    generateMock.mockRestore();
  });

  it("submits the presenter-created status through the post schema", async () => {
    const timestamp = 1_700_000_000_001;
    const dateSpy = jest.spyOn(Date, "now").mockReturnValue(timestamp);
    const view: PostView = {
      setIsLoading: jest.fn(),
      setPost: jest.fn(),
      displayErrorMessage: jest.fn(),
      displayInfoMessage: jest
        .fn()
        .mockReturnValueOnce("posting-message")
        .mockReturnValue("posted-message"),
      deleteMessage: jest.fn(),
    };
    generateMock.mockResolvedValueOnce({
      success: true,
      message: null,
    });

    try {
      await new PostPresenter(view, authToken).submitPost(
        "Hello from the presenter",
        user,
      );
    } finally {
      dateSpy.mockRestore();
    }

    expect(generateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: expect.stringContaining("post_status.yaml"),
      }),
      {
        token: authToken.token,
        status: expect.objectContaining({
          post: "Hello from the presenter",
          user: user.dto,
          timestamp,
        }),
      },
    );
    expect(view.setPost).toHaveBeenCalledWith("");
    expect(view.displayInfoMessage).toHaveBeenCalledWith(
      "Status posted!",
      2000,
    );
  });
});
