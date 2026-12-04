/** @jest-environment node */ // Partially written by AI.

import { readdirSync, readFileSync } from "fs";
import { resolve } from "path";
import { parse } from "yaml";

const schemaDirectory = resolve(__dirname, "../../src/llmas/schema");
const expectedSchemaFiles = [
  "follow.yaml",
  "get_feed_items.yaml",
  "get_followee_count.yaml",
  "get_followees.yaml",
  "get_follower_count.yaml",
  "get_followers.yaml",
  "get_is_follower_status.yaml",
  "get_story_items.yaml",
  "get_user.yaml",
  "login.yaml",
  "logout.yaml",
  "post_status.yaml",
  "register.yaml",
  "unfollow.yaml",
];

describe("LLMAS operation schemas", () => {
  it("contains exactly one schema for every migrated operation", () => {
    const actualSchemaFiles = readdirSync(schemaDirectory)
      .filter((fileName) => fileName.endsWith(".yaml"))
      .sort();

    expect(actualSchemaFiles).toEqual(expectedSchemaFiles);
  });

  it.each(expectedSchemaFiles)(
    "%s is a complete production backend specification",
    (fileName) => {
      const specification = parse(
        readFileSync(resolve(schemaDirectory, fileName), "utf8"),
      );

      expect(specification).toEqual(
        expect.objectContaining({
          llmas_type: "backend",
          input_path: expect.stringMatching(/^POST \/\S+$/),
          description: expect.any(String),
          input: expect.any(Object),
          output_schema: expect.objectContaining({
            $schema: "https://json-schema.org/draft/2020-12/schema",
            type: "object",
            additionalProperties: false,
          }),
        }),
      );
      expect(specification.description.length).toBeGreaterThan(200);
      expect(specification.description).not.toMatch(
        /LLMAS|language model|prompt|generation|migration|mock|emulation|stand-in|temporary backend|presentation backend|in-memory substitute/i,
      );
    },
  );
});
