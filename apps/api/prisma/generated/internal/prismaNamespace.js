import * as runtime from "@prisma/client/runtime/client";
export const PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError;
export const PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError;
export const PrismaClientRustPanicError = runtime.PrismaClientRustPanicError;
export const PrismaClientInitializationError = runtime.PrismaClientInitializationError;
export const PrismaClientValidationError = runtime.PrismaClientValidationError;
export const sql = runtime.sqltag;
export const empty = runtime.empty;
export const join = runtime.join;
export const raw = runtime.raw;
export const Sql = runtime.Sql;
export const Decimal = runtime.Decimal;
export const getExtensionContext = runtime.Extensions.getExtensionContext;
export const prismaVersion = {
    client: "7.0.0",
    engine: "0c19ccc313cf9911a90d99d2ac2eb0280c76c513"
};
export const NullTypes = {
    DbNull: runtime.NullTypes.DbNull,
    JsonNull: runtime.NullTypes.JsonNull,
    AnyNull: runtime.NullTypes.AnyNull,
};
export const DbNull = runtime.DbNull;
export const JsonNull = runtime.JsonNull;
export const AnyNull = runtime.AnyNull;
export const ModelName = {
    User: 'User',
    Session: 'Session',
    Account: 'Account',
    Verification: 'Verification',
    Passkey: 'Passkey',
    WatchlistItem: 'WatchlistItem',
    Note: 'Note',
    EmailCache: 'EmailCache',
    Project: 'Project',
    Column: 'Column',
    Task: 'Task'
};
export const TransactionIsolationLevel = runtime.makeStrictEnum({
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
});
export const UserScalarFieldEnum = {
    id: 'id',
    name: 'name',
    email: 'email',
    emailVerified: 'emailVerified',
    image: 'image',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const SessionScalarFieldEnum = {
    id: 'id',
    expiresAt: 'expiresAt',
    token: 'token',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    ipAddress: 'ipAddress',
    userAgent: 'userAgent',
    userId: 'userId'
};
export const AccountScalarFieldEnum = {
    id: 'id',
    accountId: 'accountId',
    providerId: 'providerId',
    userId: 'userId',
    accessToken: 'accessToken',
    refreshToken: 'refreshToken',
    idToken: 'idToken',
    accessTokenExpiresAt: 'accessTokenExpiresAt',
    refreshTokenExpiresAt: 'refreshTokenExpiresAt',
    scope: 'scope',
    password: 'password',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const VerificationScalarFieldEnum = {
    id: 'id',
    identifier: 'identifier',
    value: 'value',
    expiresAt: 'expiresAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const PasskeyScalarFieldEnum = {
    id: 'id',
    name: 'name',
    publicKey: 'publicKey',
    userId: 'userId',
    credentialID: 'credentialID',
    counter: 'counter',
    deviceType: 'deviceType',
    backedUp: 'backedUp',
    transports: 'transports',
    createdAt: 'createdAt',
    aaguid: 'aaguid'
};
export const WatchlistItemScalarFieldEnum = {
    id: 'id',
    tmdbId: 'tmdbId',
    mediaType: 'mediaType',
    title: 'title',
    overview: 'overview',
    posterUrl: 'posterUrl',
    backdropUrl: 'backdropUrl',
    voteAverage: 'voteAverage',
    voteCount: 'voteCount',
    popularity: 'popularity',
    releaseDate: 'releaseDate',
    originalLanguage: 'originalLanguage',
    adult: 'adult',
    genreIds: 'genreIds',
    createdAt: 'createdAt'
};
export const NoteScalarFieldEnum = {
    id: 'id',
    title: 'title',
    content: 'content',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    tags: 'tags'
};
export const EmailCacheScalarFieldEnum = {
    id: 'id',
    userId: 'userId',
    threadId: 'threadId',
    messageId: 'messageId',
    subject: 'subject',
    fromEmail: 'fromEmail',
    fromName: 'fromName',
    toEmail: 'toEmail',
    snippet: 'snippet',
    date: 'date',
    isRead: 'isRead',
    isStarred: 'isStarred',
    labels: 'labels',
    urgency: 'urgency',
    aiCategory: 'aiCategory',
    aiReason: 'aiReason',
    cachedAt: 'cachedAt'
};
export const ProjectScalarFieldEnum = {
    id: 'id',
    userId: 'userId',
    name: 'name',
    description: 'description',
    color: 'color',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
};
export const ColumnScalarFieldEnum = {
    id: 'id',
    projectId: 'projectId',
    name: 'name',
    color: 'color',
    position: 'position',
    createdAt: 'createdAt'
};
export const TaskScalarFieldEnum = {
    id: 'id',
    projectId: 'projectId',
    columnId: 'columnId',
    userId: 'userId',
    title: 'title',
    description: 'description',
    notes: 'notes',
    priority: 'priority',
    dueDate: 'dueDate',
    position: 'position',
    labels: 'labels',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    isUrgent: 'isUrgent',
    isImportant: 'isImportant',
    myDayDate: 'myDayDate',
    completedAt: 'completedAt',
    isRecurring: 'isRecurring',
    recurrenceRule: 'recurrenceRule',
    recurrenceParentId: 'recurrenceParentId'
};
export const SortOrder = {
    asc: 'asc',
    desc: 'desc'
};
export const JsonNullValueInput = {
    JsonNull: JsonNull
};
export const NullableJsonNullValueInput = {
    DbNull: DbNull,
    JsonNull: JsonNull
};
export const QueryMode = {
    default: 'default',
    insensitive: 'insensitive'
};
export const NullsOrder = {
    first: 'first',
    last: 'last'
};
export const JsonNullValueFilter = {
    DbNull: DbNull,
    JsonNull: JsonNull,
    AnyNull: AnyNull
};
export const defineExtension = runtime.Extensions.defineExtension;
//# sourceMappingURL=prismaNamespace.js.map