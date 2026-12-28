export const roles = ['USER', 'MANAGER', 'ADMIN'] as const;
export const postStatuses = ['APPROVED', 'PENDING', 'REJECTED'] as const;
export type Role = typeof roles[number];
export type PostStatus = typeof postStatuses[number];

export type Decoder<T> = (value: unknown) => T;
type JsonObject = Record<string, unknown>;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function object(value: unknown): JsonObject {
  if (isObject(value)) return value;
  throw new Error('Expected a JSON object.');
}

function string(value: unknown): string {
  if (typeof value === 'string') return value;
  throw new Error('Expected a string.');
}

function optionalString(value: unknown) {
  return value == null ? undefined : string(value);
}

function number(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  throw new Error('Expected a finite number.');
}

function boolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  throw new Error('Expected a boolean.');
}

function member<T extends string>(values: readonly T[], input: unknown): T {
  const value = values.find(item => item === input);
  if (value !== undefined) return value;
  throw new Error('Unexpected enum value.');
}

export const arrayOf = <T>(decode: Decoder<T>): Decoder<T[]> => input => {
  if (!Array.isArray(input)) throw new Error('Expected an array.');
  return input.map(decode);
};

const ids = arrayOf(string);

function decodeProfile(input: unknown) {
  const value = input == null ? {} : object(input);
  return { name: optionalString(value.name) ?? '', avatar: optionalString(value.avatar) ?? '', bio: optionalString(value.bio) ?? '' };
}

export function decodeUser(input: unknown) {
  const value = object(input);
  return {
    _id: string(value._id), username: string(value.username), email: string(value.email),
    role: member(roles, value.role), profile: decodeProfile(value.profile),
    createdAt: string(value.createdAt), updatedAt: optionalString(value.updatedAt), lastLogin: optionalString(value.lastLogin),
    isBanned: value.isBanned == null ? false : boolean(value.isBanned),
    followers: ids(value.followers ?? []), following: ids(value.following ?? []),
    bookmarkedPosts: ids(value.bookmarkedPosts ?? []), upvotedPosts: ids(value.upvotedPosts ?? []),
    downvotedPosts: ids(value.downvotedPosts ?? []),
  };
}

export type User = ReturnType<typeof decodeUser>;
export type Session = { token: string; user: User };

export function decodeSession(value: JsonObject): Session {
  return { token: string(value.token), user: decodeUser(value.user) };
}

export function decodeTaxonomy(input: unknown) {
  const value = object(input);
  return {
    _id: string(value._id), name: string(value.name), slug: optionalString(value.slug),
    isActive: value.isActive == null || boolean(value.isActive),
    publicPostCount: typeof value.publicPostCount === 'number' ? value.publicPostCount : undefined,
  };
}
export type Taxonomy = ReturnType<typeof decodeTaxonomy>;

function decodeAuthor(input: unknown) {
  const value = object(input);
  return {
    _id: string(value._id), username: optionalString(value.username), profile: decodeProfile(value.profile),
    isBanned: value.isBanned == null ? undefined : boolean(value.isBanned),
  };
}

function reference<T>(input: unknown, decode: Decoder<T>): T | string | null {
  if (input == null) return null;
  return typeof input === 'string' ? input : decode(input);
}

export function referenceId(value: { _id: string } | string | null | undefined) {
  return typeof value === 'string' ? value : value?._id;
}

export function populated<T extends { _id: string }>(value: T | string | null | undefined): T | undefined {
  return typeof value === 'object' && value !== null ? value : undefined;
}

export function decodePostState(input: unknown) {
  const value = object(input);
  return {
    _id: string(value._id), status: member(postStatuses, value.status),
    isHidden: boolean(value.isHidden ?? false),
    publishedAt: optionalString(value.publishedAt), reviewVersion: optionalString(value.reviewVersion),
    rejectionReason: optionalString(value.rejectionReason), revisionId: optionalString(value.revisionId),
    approvalEligibility: value.approvalEligibility == null ? undefined :
      member(['ALLOWED', 'OTHER_REVIEWER_REQUIRED', 'REASON_REQUIRED'] as const, value.approvalEligibility),
  };
}
export type PostState = ReturnType<typeof decodePostState>;

export const moderationActions = [
  'APPROVED', 'REJECTED', 'RETURNED_TO_REVIEW', 'RESUBMITTED', 'SELF_APPROVED',
  'EMERGENCY_HIDDEN', 'EMERGENCY_RESTORED',
] as const;

export function decodeModerationEntry(input: unknown) {
  const value = object(input);
  return {
    action: member(moderationActions, value.action),
    actorUsername: string(value.actorUsername),
    at: string(value.at),
    round: number(value.round),
    reason: optionalString(value.reason),
  };
}

export function decodePost(input: unknown) {
  const value = object(input);
  return {
    ...decodePostState(value),
    title: string(value.title), thumbnail: optionalString(value.thumbnail), content: string(value.content),
    authorId: reference(value.authorId, decodeAuthor), categoryId: reference(value.categoryId, decodeTaxonomy),
    tagsId: arrayOf(item => reference(item, decodeTaxonomy))(value.tagsId ?? []),
    createdAt: string(value.createdAt), upvotesCount: number(value.upvotesCount ?? 0),
    totalCommentsCount: number(value.totalCommentsCount ?? 0), views: number(value.views ?? 0),
  };
}
export type Post = ReturnType<typeof decodePost>;

export function decodeComment(input: unknown) {
  const value = object(input);
  return {
    _id: string(value._id), content: string(value.content), createdAt: string(value.createdAt),
    authorId: reference(value.authorId, decodeAuthor),
  };
}
export type Comment = ReturnType<typeof decodeComment>;

export function decodeNotification(input: unknown) {
  const value = object(input);
  const url = string(value.url);
  return {
    _id: string(value._id), message: string(value.message), createdAt: string(value.createdAt),
    isRead: boolean(value.isRead ?? false),
    url: url.startsWith('/') && !url.startsWith('//') && !url.includes('\\') ? url : '/notifications',
  };
}

export const decodePostList = (value: JsonObject) => ({
  data: arrayOf(decodePost)(value.data), totalItems: number(value.totalItems),
});

export const decodeFeedPage = (value: JsonObject) => ({
  data: arrayOf(decodePost)(value.data),
  nextCursor: value.nextCursor === null ? null : string(value.nextCursor),
});

export function decodeAccounts(value: JsonObject) {
  const pagination = object(value.pagination);
  return { data: arrayOf(decodeUser)(value.data), pagination: {
    totalPages: number(pagination.totalPages), totalItems: number(pagination.totalItems),
  } };
}

export const decodeAccountRole = (value: JsonObject) => ({ user: { role: member(roles, object(value.user).role) } });

const decodeRegistration = (input: unknown) => {
  const value = object(input);
  return { date: string(value.date), count: number(value.count) };
};
export const decodeRegistrations = (input: unknown) => ({ registrations: arrayOf(decodeRegistration)(object(input).registrations) });
export function decodePostStats(input: unknown) {
  const value = object(input);
  return { approved: number(value.approved), pending: number(value.pending), rejected: number(value.rejected) };
}
export const decodePostStatsPayload = (input: unknown) => ({ postStats: decodePostStats(object(input).postStats) });
export function decodeStatistics(input: unknown) {
  const value = object(input);
  const users = object(value.userStats);
  return {
    totalUsers: number(value.totalUsers), totalPosts: number(value.totalPosts),
    totalCategories: number(value.totalCategories), totalTags: number(value.totalTags),
    userStats: { admin: number(users.admin), manager: number(users.manager), user: number(users.user), banned: number(users.banned) },
    postStats: decodePostStats(value.postStats), userRegistrations: arrayOf(decodeRegistration)(value.userRegistrations ?? []),
  };
}
export type Statistics = ReturnType<typeof decodeStatistics>;

export const decodeUpload = (value: JsonObject) => ({ url: string(value.url) });
