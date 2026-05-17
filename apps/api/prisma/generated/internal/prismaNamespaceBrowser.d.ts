import * as runtime from "@prisma/client/runtime/index-browser";
export type * from '../models';
export type * from './prismaNamespace';
export declare const Decimal: typeof runtime.Decimal;
export declare const NullTypes: {
    DbNull: (new (secret: never) => typeof runtime.DbNull);
    JsonNull: (new (secret: never) => typeof runtime.JsonNull);
    AnyNull: (new (secret: never) => typeof runtime.AnyNull);
};
export declare const DbNull: import("@prisma/client-runtime-utils").DbNullClass;
export declare const JsonNull: import("@prisma/client-runtime-utils").JsonNullClass;
export declare const AnyNull: import("@prisma/client-runtime-utils").AnyNullClass;
export declare const ModelName: {
    readonly User: "User";
    readonly Session: "Session";
    readonly Account: "Account";
    readonly Verification: "Verification";
    readonly Passkey: "Passkey";
    readonly WatchlistItem: "WatchlistItem";
    readonly Note: "Note";
    readonly EmailCache: "EmailCache";
    readonly Project: "Project";
    readonly Column: "Column";
    readonly Task: "Task";
};
export type ModelName = (typeof ModelName)[keyof typeof ModelName];
export declare const TransactionIsolationLevel: {
    readonly ReadUncommitted: "ReadUncommitted";
    readonly ReadCommitted: "ReadCommitted";
    readonly RepeatableRead: "RepeatableRead";
    readonly Serializable: "Serializable";
};
export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel];
export declare const UserScalarFieldEnum: {
    readonly id: "id";
    readonly name: "name";
    readonly email: "email";
    readonly emailVerified: "emailVerified";
    readonly image: "image";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
};
export type UserScalarFieldEnum = (typeof UserScalarFieldEnum)[keyof typeof UserScalarFieldEnum];
export declare const SessionScalarFieldEnum: {
    readonly id: "id";
    readonly expiresAt: "expiresAt";
    readonly token: "token";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
    readonly ipAddress: "ipAddress";
    readonly userAgent: "userAgent";
    readonly userId: "userId";
};
export type SessionScalarFieldEnum = (typeof SessionScalarFieldEnum)[keyof typeof SessionScalarFieldEnum];
export declare const AccountScalarFieldEnum: {
    readonly id: "id";
    readonly accountId: "accountId";
    readonly providerId: "providerId";
    readonly userId: "userId";
    readonly accessToken: "accessToken";
    readonly refreshToken: "refreshToken";
    readonly idToken: "idToken";
    readonly accessTokenExpiresAt: "accessTokenExpiresAt";
    readonly refreshTokenExpiresAt: "refreshTokenExpiresAt";
    readonly scope: "scope";
    readonly password: "password";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
};
export type AccountScalarFieldEnum = (typeof AccountScalarFieldEnum)[keyof typeof AccountScalarFieldEnum];
export declare const VerificationScalarFieldEnum: {
    readonly id: "id";
    readonly identifier: "identifier";
    readonly value: "value";
    readonly expiresAt: "expiresAt";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
};
export type VerificationScalarFieldEnum = (typeof VerificationScalarFieldEnum)[keyof typeof VerificationScalarFieldEnum];
export declare const PasskeyScalarFieldEnum: {
    readonly id: "id";
    readonly name: "name";
    readonly publicKey: "publicKey";
    readonly userId: "userId";
    readonly credentialID: "credentialID";
    readonly counter: "counter";
    readonly deviceType: "deviceType";
    readonly backedUp: "backedUp";
    readonly transports: "transports";
    readonly createdAt: "createdAt";
    readonly aaguid: "aaguid";
};
export type PasskeyScalarFieldEnum = (typeof PasskeyScalarFieldEnum)[keyof typeof PasskeyScalarFieldEnum];
export declare const WatchlistItemScalarFieldEnum: {
    readonly id: "id";
    readonly tmdbId: "tmdbId";
    readonly mediaType: "mediaType";
    readonly title: "title";
    readonly overview: "overview";
    readonly posterUrl: "posterUrl";
    readonly backdropUrl: "backdropUrl";
    readonly voteAverage: "voteAverage";
    readonly voteCount: "voteCount";
    readonly popularity: "popularity";
    readonly releaseDate: "releaseDate";
    readonly originalLanguage: "originalLanguage";
    readonly adult: "adult";
    readonly genreIds: "genreIds";
    readonly createdAt: "createdAt";
};
export type WatchlistItemScalarFieldEnum = (typeof WatchlistItemScalarFieldEnum)[keyof typeof WatchlistItemScalarFieldEnum];
export declare const NoteScalarFieldEnum: {
    readonly id: "id";
    readonly title: "title";
    readonly content: "content";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
    readonly tags: "tags";
};
export type NoteScalarFieldEnum = (typeof NoteScalarFieldEnum)[keyof typeof NoteScalarFieldEnum];
export declare const EmailCacheScalarFieldEnum: {
    readonly id: "id";
    readonly userId: "userId";
    readonly threadId: "threadId";
    readonly messageId: "messageId";
    readonly subject: "subject";
    readonly fromEmail: "fromEmail";
    readonly fromName: "fromName";
    readonly toEmail: "toEmail";
    readonly snippet: "snippet";
    readonly date: "date";
    readonly isRead: "isRead";
    readonly isStarred: "isStarred";
    readonly labels: "labels";
    readonly urgency: "urgency";
    readonly aiCategory: "aiCategory";
    readonly aiReason: "aiReason";
    readonly cachedAt: "cachedAt";
};
export type EmailCacheScalarFieldEnum = (typeof EmailCacheScalarFieldEnum)[keyof typeof EmailCacheScalarFieldEnum];
export declare const ProjectScalarFieldEnum: {
    readonly id: "id";
    readonly userId: "userId";
    readonly name: "name";
    readonly description: "description";
    readonly color: "color";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
};
export type ProjectScalarFieldEnum = (typeof ProjectScalarFieldEnum)[keyof typeof ProjectScalarFieldEnum];
export declare const ColumnScalarFieldEnum: {
    readonly id: "id";
    readonly projectId: "projectId";
    readonly name: "name";
    readonly color: "color";
    readonly position: "position";
    readonly createdAt: "createdAt";
};
export type ColumnScalarFieldEnum = (typeof ColumnScalarFieldEnum)[keyof typeof ColumnScalarFieldEnum];
export declare const TaskScalarFieldEnum: {
    readonly id: "id";
    readonly projectId: "projectId";
    readonly columnId: "columnId";
    readonly userId: "userId";
    readonly title: "title";
    readonly description: "description";
    readonly notes: "notes";
    readonly priority: "priority";
    readonly dueDate: "dueDate";
    readonly position: "position";
    readonly labels: "labels";
    readonly createdAt: "createdAt";
    readonly updatedAt: "updatedAt";
    readonly isUrgent: "isUrgent";
    readonly isImportant: "isImportant";
    readonly myDayDate: "myDayDate";
    readonly completedAt: "completedAt";
    readonly isRecurring: "isRecurring";
    readonly recurrenceRule: "recurrenceRule";
    readonly recurrenceParentId: "recurrenceParentId";
};
export type TaskScalarFieldEnum = (typeof TaskScalarFieldEnum)[keyof typeof TaskScalarFieldEnum];
export declare const SortOrder: {
    readonly asc: "asc";
    readonly desc: "desc";
};
export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];
export declare const JsonNullValueInput: {
    readonly JsonNull: "JsonNull";
};
export type JsonNullValueInput = (typeof JsonNullValueInput)[keyof typeof JsonNullValueInput];
export declare const NullableJsonNullValueInput: {
    readonly DbNull: "DbNull";
    readonly JsonNull: "JsonNull";
};
export type NullableJsonNullValueInput = (typeof NullableJsonNullValueInput)[keyof typeof NullableJsonNullValueInput];
export declare const QueryMode: {
    readonly default: "default";
    readonly insensitive: "insensitive";
};
export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode];
export declare const NullsOrder: {
    readonly first: "first";
    readonly last: "last";
};
export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder];
export declare const JsonNullValueFilter: {
    readonly DbNull: "DbNull";
    readonly JsonNull: "JsonNull";
    readonly AnyNull: "AnyNull";
};
export type JsonNullValueFilter = (typeof JsonNullValueFilter)[keyof typeof JsonNullValueFilter];
//# sourceMappingURL=prismaNamespaceBrowser.d.ts.map