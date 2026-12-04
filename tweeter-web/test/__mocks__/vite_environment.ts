// Partially written by AI.

export function configuredLlmasUrl(): string {
  return "http://127.0.0.1:42781";
}

const schemaUrl = (name: string): URL =>
  new URL(`https://test.invalid/llmas/schema/${name}.yaml`);

export const llmasSchemas = {
  login: schemaUrl("login"),
  register: schemaUrl("register"),
  logout: schemaUrl("logout"),
  followees: schemaUrl("get_followees"),
  followers: schemaUrl("get_followers"),
  feedItems: schemaUrl("get_feed_items"),
  storyItems: schemaUrl("get_story_items"),
  postStatus: schemaUrl("post_status"),
  getUser: schemaUrl("get_user"),
  getIsFollowerStatus: schemaUrl("get_is_follower_status"),
  getFolloweeCount: schemaUrl("get_followee_count"),
  getFollowerCount: schemaUrl("get_follower_count"),
  follow: schemaUrl("follow"),
  unfollow: schemaUrl("unfollow"),
} as const;
