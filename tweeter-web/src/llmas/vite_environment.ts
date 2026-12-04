// Partially written by AI.

const DEFAULT_LLMAS_URL = "http://127.0.0.1:42781";

function readEnvironmentValue(name: "VITE_LLMAS_URL"): string | undefined {
  const value = import.meta.env[name];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function configuredLlmasUrl(): string {
  return (readEnvironmentValue("VITE_LLMAS_URL") || DEFAULT_LLMAS_URL).replace(
    /\/$/,
    "",
  );
}

export const llmasSchemas = {
  login: new URL("./schema/login.yaml", import.meta.url),
  register: new URL("./schema/register.yaml", import.meta.url),
  logout: new URL("./schema/logout.yaml", import.meta.url),
  followees: new URL("./schema/get_followees.yaml", import.meta.url),
  followers: new URL("./schema/get_followers.yaml", import.meta.url),
  feedItems: new URL("./schema/get_feed_items.yaml", import.meta.url),
  storyItems: new URL("./schema/get_story_items.yaml", import.meta.url),
  postStatus: new URL("./schema/post_status.yaml", import.meta.url),
  getUser: new URL("./schema/get_user.yaml", import.meta.url),
  getIsFollowerStatus: new URL(
    "./schema/get_is_follower_status.yaml",
    import.meta.url,
  ),
  getFolloweeCount: new URL(
    "./schema/get_followee_count.yaml",
    import.meta.url,
  ),
  getFollowerCount: new URL(
    "./schema/get_follower_count.yaml",
    import.meta.url,
  ),
  follow: new URL("./schema/follow.yaml", import.meta.url),
  unfollow: new URL("./schema/unfollow.yaml", import.meta.url),
} as const;
