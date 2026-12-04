/** @jest-environment node */ // Partially written by AI.

import { AuthToken, Status, Type, User } from "tweeter-shared";
import { llmasServer } from "../../src/llmas/server_fascade";
import { StatusService } from "../../src/model/service/StatusService";

describe("StatusService LLMAS integration", () => {
  const user = new User(
    "Ada",
    "Lovelace",
    "@ada",
    "https://example.com/ada.png",
  );
  const authToken = new AuthToken("session-token", 1_700_000_000_000);
  const status = new Status(
    "A persisted status",
    user,
    1_700_000_000_001,
  );
  const generateMock = jest.spyOn(llmasServer, "generate");

  beforeEach(() => {
    generateMock.mockReset();
  });

  afterAll(() => {
    generateMock.mockRestore();
  });

  it("passes the page cursor and returns converted story statuses", async () => {
    generateMock.mockResolvedValueOnce({
      success: true,
      message: null,
      items: [status.dto],
      hasMore: false,
    });

    const [items, hasMore] = await new StatusService().loadMoreStoryItems(
      authToken,
      user.alias,
      10,
      status,
    );

    expect(items.map((item) => item.dto)).toEqual([status.dto]);
    expect(hasMore).toBe(false);
    expect(generateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: expect.stringContaining("get_story_items.yaml"),
      }),
      {
        token: authToken.token,
        userAlias: user.alias,
        pageSize: 10,
        lastItem: {
          ...status.dto,
          segments: [
            expect.objectContaining({
              type: Type.text,
            }),
          ],
        },
      },
    );
  });
});
