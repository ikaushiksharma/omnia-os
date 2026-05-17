import type * as runtime from "@prisma/client/runtime/client";
import type * as Prisma from "../internal/prismaNamespace";
export type WatchlistItemModel = runtime.Types.Result.DefaultSelection<Prisma.$WatchlistItemPayload>;
export type AggregateWatchlistItem = {
    _count: WatchlistItemCountAggregateOutputType | null;
    _avg: WatchlistItemAvgAggregateOutputType | null;
    _sum: WatchlistItemSumAggregateOutputType | null;
    _min: WatchlistItemMinAggregateOutputType | null;
    _max: WatchlistItemMaxAggregateOutputType | null;
};
export type WatchlistItemAvgAggregateOutputType = {
    id: number | null;
    tmdbId: number | null;
    voteAverage: number | null;
    voteCount: number | null;
    popularity: number | null;
    genreIds: number | null;
};
export type WatchlistItemSumAggregateOutputType = {
    id: number | null;
    tmdbId: number | null;
    voteAverage: number | null;
    voteCount: number | null;
    popularity: number | null;
    genreIds: number[];
};
export type WatchlistItemMinAggregateOutputType = {
    id: number | null;
    tmdbId: number | null;
    mediaType: string | null;
    title: string | null;
    overview: string | null;
    posterUrl: string | null;
    backdropUrl: string | null;
    voteAverage: number | null;
    voteCount: number | null;
    popularity: number | null;
    releaseDate: string | null;
    originalLanguage: string | null;
    adult: boolean | null;
    createdAt: Date | null;
};
export type WatchlistItemMaxAggregateOutputType = {
    id: number | null;
    tmdbId: number | null;
    mediaType: string | null;
    title: string | null;
    overview: string | null;
    posterUrl: string | null;
    backdropUrl: string | null;
    voteAverage: number | null;
    voteCount: number | null;
    popularity: number | null;
    releaseDate: string | null;
    originalLanguage: string | null;
    adult: boolean | null;
    createdAt: Date | null;
};
export type WatchlistItemCountAggregateOutputType = {
    id: number;
    tmdbId: number;
    mediaType: number;
    title: number;
    overview: number;
    posterUrl: number;
    backdropUrl: number;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate: number;
    originalLanguage: number;
    adult: number;
    genreIds: number;
    createdAt: number;
    _all: number;
};
export type WatchlistItemAvgAggregateInputType = {
    id?: true;
    tmdbId?: true;
    voteAverage?: true;
    voteCount?: true;
    popularity?: true;
    genreIds?: true;
};
export type WatchlistItemSumAggregateInputType = {
    id?: true;
    tmdbId?: true;
    voteAverage?: true;
    voteCount?: true;
    popularity?: true;
    genreIds?: true;
};
export type WatchlistItemMinAggregateInputType = {
    id?: true;
    tmdbId?: true;
    mediaType?: true;
    title?: true;
    overview?: true;
    posterUrl?: true;
    backdropUrl?: true;
    voteAverage?: true;
    voteCount?: true;
    popularity?: true;
    releaseDate?: true;
    originalLanguage?: true;
    adult?: true;
    createdAt?: true;
};
export type WatchlistItemMaxAggregateInputType = {
    id?: true;
    tmdbId?: true;
    mediaType?: true;
    title?: true;
    overview?: true;
    posterUrl?: true;
    backdropUrl?: true;
    voteAverage?: true;
    voteCount?: true;
    popularity?: true;
    releaseDate?: true;
    originalLanguage?: true;
    adult?: true;
    createdAt?: true;
};
export type WatchlistItemCountAggregateInputType = {
    id?: true;
    tmdbId?: true;
    mediaType?: true;
    title?: true;
    overview?: true;
    posterUrl?: true;
    backdropUrl?: true;
    voteAverage?: true;
    voteCount?: true;
    popularity?: true;
    releaseDate?: true;
    originalLanguage?: true;
    adult?: true;
    genreIds?: true;
    createdAt?: true;
    _all?: true;
};
export type WatchlistItemAggregateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WatchlistItemWhereInput;
    orderBy?: Prisma.WatchlistItemOrderByWithRelationInput | Prisma.WatchlistItemOrderByWithRelationInput[];
    cursor?: Prisma.WatchlistItemWhereUniqueInput;
    take?: number;
    skip?: number;
    _count?: true | WatchlistItemCountAggregateInputType;
    _avg?: WatchlistItemAvgAggregateInputType;
    _sum?: WatchlistItemSumAggregateInputType;
    _min?: WatchlistItemMinAggregateInputType;
    _max?: WatchlistItemMaxAggregateInputType;
};
export type GetWatchlistItemAggregateType<T extends WatchlistItemAggregateArgs> = {
    [P in keyof T & keyof AggregateWatchlistItem]: P extends '_count' | 'count' ? T[P] extends true ? number : Prisma.GetScalarType<T[P], AggregateWatchlistItem[P]> : Prisma.GetScalarType<T[P], AggregateWatchlistItem[P]>;
};
export type WatchlistItemGroupByArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WatchlistItemWhereInput;
    orderBy?: Prisma.WatchlistItemOrderByWithAggregationInput | Prisma.WatchlistItemOrderByWithAggregationInput[];
    by: Prisma.WatchlistItemScalarFieldEnum[] | Prisma.WatchlistItemScalarFieldEnum;
    having?: Prisma.WatchlistItemScalarWhereWithAggregatesInput;
    take?: number;
    skip?: number;
    _count?: WatchlistItemCountAggregateInputType | true;
    _avg?: WatchlistItemAvgAggregateInputType;
    _sum?: WatchlistItemSumAggregateInputType;
    _min?: WatchlistItemMinAggregateInputType;
    _max?: WatchlistItemMaxAggregateInputType;
};
export type WatchlistItemGroupByOutputType = {
    id: number;
    tmdbId: number;
    mediaType: string;
    title: string;
    overview: string;
    posterUrl: string | null;
    backdropUrl: string | null;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate: string | null;
    originalLanguage: string;
    adult: boolean;
    genreIds: number[];
    createdAt: Date;
    _count: WatchlistItemCountAggregateOutputType | null;
    _avg: WatchlistItemAvgAggregateOutputType | null;
    _sum: WatchlistItemSumAggregateOutputType | null;
    _min: WatchlistItemMinAggregateOutputType | null;
    _max: WatchlistItemMaxAggregateOutputType | null;
};
type GetWatchlistItemGroupByPayload<T extends WatchlistItemGroupByArgs> = Prisma.PrismaPromise<Array<Prisma.PickEnumerable<WatchlistItemGroupByOutputType, T['by']> & {
    [P in ((keyof T) & (keyof WatchlistItemGroupByOutputType))]: P extends '_count' ? T[P] extends boolean ? number : Prisma.GetScalarType<T[P], WatchlistItemGroupByOutputType[P]> : Prisma.GetScalarType<T[P], WatchlistItemGroupByOutputType[P]>;
}>>;
export type WatchlistItemWhereInput = {
    AND?: Prisma.WatchlistItemWhereInput | Prisma.WatchlistItemWhereInput[];
    OR?: Prisma.WatchlistItemWhereInput[];
    NOT?: Prisma.WatchlistItemWhereInput | Prisma.WatchlistItemWhereInput[];
    id?: Prisma.IntFilter<"WatchlistItem"> | number;
    tmdbId?: Prisma.IntFilter<"WatchlistItem"> | number;
    mediaType?: Prisma.StringFilter<"WatchlistItem"> | string;
    title?: Prisma.StringFilter<"WatchlistItem"> | string;
    overview?: Prisma.StringFilter<"WatchlistItem"> | string;
    posterUrl?: Prisma.StringNullableFilter<"WatchlistItem"> | string | null;
    backdropUrl?: Prisma.StringNullableFilter<"WatchlistItem"> | string | null;
    voteAverage?: Prisma.FloatFilter<"WatchlistItem"> | number;
    voteCount?: Prisma.IntFilter<"WatchlistItem"> | number;
    popularity?: Prisma.FloatFilter<"WatchlistItem"> | number;
    releaseDate?: Prisma.StringNullableFilter<"WatchlistItem"> | string | null;
    originalLanguage?: Prisma.StringFilter<"WatchlistItem"> | string;
    adult?: Prisma.BoolFilter<"WatchlistItem"> | boolean;
    genreIds?: Prisma.IntNullableListFilter<"WatchlistItem">;
    createdAt?: Prisma.DateTimeFilter<"WatchlistItem"> | Date | string;
};
export type WatchlistItemOrderByWithRelationInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    mediaType?: Prisma.SortOrder;
    title?: Prisma.SortOrder;
    overview?: Prisma.SortOrder;
    posterUrl?: Prisma.SortOrderInput | Prisma.SortOrder;
    backdropUrl?: Prisma.SortOrderInput | Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    releaseDate?: Prisma.SortOrderInput | Prisma.SortOrder;
    originalLanguage?: Prisma.SortOrder;
    adult?: Prisma.SortOrder;
    genreIds?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WatchlistItemWhereUniqueInput = Prisma.AtLeast<{
    id?: number;
    tmdbId_mediaType?: Prisma.WatchlistItemTmdbIdMediaTypeCompoundUniqueInput;
    AND?: Prisma.WatchlistItemWhereInput | Prisma.WatchlistItemWhereInput[];
    OR?: Prisma.WatchlistItemWhereInput[];
    NOT?: Prisma.WatchlistItemWhereInput | Prisma.WatchlistItemWhereInput[];
    tmdbId?: Prisma.IntFilter<"WatchlistItem"> | number;
    mediaType?: Prisma.StringFilter<"WatchlistItem"> | string;
    title?: Prisma.StringFilter<"WatchlistItem"> | string;
    overview?: Prisma.StringFilter<"WatchlistItem"> | string;
    posterUrl?: Prisma.StringNullableFilter<"WatchlistItem"> | string | null;
    backdropUrl?: Prisma.StringNullableFilter<"WatchlistItem"> | string | null;
    voteAverage?: Prisma.FloatFilter<"WatchlistItem"> | number;
    voteCount?: Prisma.IntFilter<"WatchlistItem"> | number;
    popularity?: Prisma.FloatFilter<"WatchlistItem"> | number;
    releaseDate?: Prisma.StringNullableFilter<"WatchlistItem"> | string | null;
    originalLanguage?: Prisma.StringFilter<"WatchlistItem"> | string;
    adult?: Prisma.BoolFilter<"WatchlistItem"> | boolean;
    genreIds?: Prisma.IntNullableListFilter<"WatchlistItem">;
    createdAt?: Prisma.DateTimeFilter<"WatchlistItem"> | Date | string;
}, "id" | "tmdbId_mediaType">;
export type WatchlistItemOrderByWithAggregationInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    mediaType?: Prisma.SortOrder;
    title?: Prisma.SortOrder;
    overview?: Prisma.SortOrder;
    posterUrl?: Prisma.SortOrderInput | Prisma.SortOrder;
    backdropUrl?: Prisma.SortOrderInput | Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    releaseDate?: Prisma.SortOrderInput | Prisma.SortOrder;
    originalLanguage?: Prisma.SortOrder;
    adult?: Prisma.SortOrder;
    genreIds?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
    _count?: Prisma.WatchlistItemCountOrderByAggregateInput;
    _avg?: Prisma.WatchlistItemAvgOrderByAggregateInput;
    _max?: Prisma.WatchlistItemMaxOrderByAggregateInput;
    _min?: Prisma.WatchlistItemMinOrderByAggregateInput;
    _sum?: Prisma.WatchlistItemSumOrderByAggregateInput;
};
export type WatchlistItemScalarWhereWithAggregatesInput = {
    AND?: Prisma.WatchlistItemScalarWhereWithAggregatesInput | Prisma.WatchlistItemScalarWhereWithAggregatesInput[];
    OR?: Prisma.WatchlistItemScalarWhereWithAggregatesInput[];
    NOT?: Prisma.WatchlistItemScalarWhereWithAggregatesInput | Prisma.WatchlistItemScalarWhereWithAggregatesInput[];
    id?: Prisma.IntWithAggregatesFilter<"WatchlistItem"> | number;
    tmdbId?: Prisma.IntWithAggregatesFilter<"WatchlistItem"> | number;
    mediaType?: Prisma.StringWithAggregatesFilter<"WatchlistItem"> | string;
    title?: Prisma.StringWithAggregatesFilter<"WatchlistItem"> | string;
    overview?: Prisma.StringWithAggregatesFilter<"WatchlistItem"> | string;
    posterUrl?: Prisma.StringNullableWithAggregatesFilter<"WatchlistItem"> | string | null;
    backdropUrl?: Prisma.StringNullableWithAggregatesFilter<"WatchlistItem"> | string | null;
    voteAverage?: Prisma.FloatWithAggregatesFilter<"WatchlistItem"> | number;
    voteCount?: Prisma.IntWithAggregatesFilter<"WatchlistItem"> | number;
    popularity?: Prisma.FloatWithAggregatesFilter<"WatchlistItem"> | number;
    releaseDate?: Prisma.StringNullableWithAggregatesFilter<"WatchlistItem"> | string | null;
    originalLanguage?: Prisma.StringWithAggregatesFilter<"WatchlistItem"> | string;
    adult?: Prisma.BoolWithAggregatesFilter<"WatchlistItem"> | boolean;
    genreIds?: Prisma.IntNullableListFilter<"WatchlistItem">;
    createdAt?: Prisma.DateTimeWithAggregatesFilter<"WatchlistItem"> | Date | string;
};
export type WatchlistItemCreateInput = {
    tmdbId: number;
    mediaType: string;
    title: string;
    overview: string;
    posterUrl?: string | null;
    backdropUrl?: string | null;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate?: string | null;
    originalLanguage: string;
    adult?: boolean;
    genreIds?: Prisma.WatchlistItemCreategenreIdsInput | number[];
    createdAt?: Date | string;
};
export type WatchlistItemUncheckedCreateInput = {
    id?: number;
    tmdbId: number;
    mediaType: string;
    title: string;
    overview: string;
    posterUrl?: string | null;
    backdropUrl?: string | null;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate?: string | null;
    originalLanguage: string;
    adult?: boolean;
    genreIds?: Prisma.WatchlistItemCreategenreIdsInput | number[];
    createdAt?: Date | string;
};
export type WatchlistItemUpdateInput = {
    tmdbId?: Prisma.IntFieldUpdateOperationsInput | number;
    mediaType?: Prisma.StringFieldUpdateOperationsInput | string;
    title?: Prisma.StringFieldUpdateOperationsInput | string;
    overview?: Prisma.StringFieldUpdateOperationsInput | string;
    posterUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    backdropUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    voteAverage?: Prisma.FloatFieldUpdateOperationsInput | number;
    voteCount?: Prisma.IntFieldUpdateOperationsInput | number;
    popularity?: Prisma.FloatFieldUpdateOperationsInput | number;
    releaseDate?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    originalLanguage?: Prisma.StringFieldUpdateOperationsInput | string;
    adult?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    genreIds?: Prisma.WatchlistItemUpdategenreIdsInput | number[];
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WatchlistItemUncheckedUpdateInput = {
    id?: Prisma.IntFieldUpdateOperationsInput | number;
    tmdbId?: Prisma.IntFieldUpdateOperationsInput | number;
    mediaType?: Prisma.StringFieldUpdateOperationsInput | string;
    title?: Prisma.StringFieldUpdateOperationsInput | string;
    overview?: Prisma.StringFieldUpdateOperationsInput | string;
    posterUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    backdropUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    voteAverage?: Prisma.FloatFieldUpdateOperationsInput | number;
    voteCount?: Prisma.IntFieldUpdateOperationsInput | number;
    popularity?: Prisma.FloatFieldUpdateOperationsInput | number;
    releaseDate?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    originalLanguage?: Prisma.StringFieldUpdateOperationsInput | string;
    adult?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    genreIds?: Prisma.WatchlistItemUpdategenreIdsInput | number[];
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WatchlistItemCreateManyInput = {
    id?: number;
    tmdbId: number;
    mediaType: string;
    title: string;
    overview: string;
    posterUrl?: string | null;
    backdropUrl?: string | null;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate?: string | null;
    originalLanguage: string;
    adult?: boolean;
    genreIds?: Prisma.WatchlistItemCreategenreIdsInput | number[];
    createdAt?: Date | string;
};
export type WatchlistItemUpdateManyMutationInput = {
    tmdbId?: Prisma.IntFieldUpdateOperationsInput | number;
    mediaType?: Prisma.StringFieldUpdateOperationsInput | string;
    title?: Prisma.StringFieldUpdateOperationsInput | string;
    overview?: Prisma.StringFieldUpdateOperationsInput | string;
    posterUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    backdropUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    voteAverage?: Prisma.FloatFieldUpdateOperationsInput | number;
    voteCount?: Prisma.IntFieldUpdateOperationsInput | number;
    popularity?: Prisma.FloatFieldUpdateOperationsInput | number;
    releaseDate?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    originalLanguage?: Prisma.StringFieldUpdateOperationsInput | string;
    adult?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    genreIds?: Prisma.WatchlistItemUpdategenreIdsInput | number[];
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type WatchlistItemUncheckedUpdateManyInput = {
    id?: Prisma.IntFieldUpdateOperationsInput | number;
    tmdbId?: Prisma.IntFieldUpdateOperationsInput | number;
    mediaType?: Prisma.StringFieldUpdateOperationsInput | string;
    title?: Prisma.StringFieldUpdateOperationsInput | string;
    overview?: Prisma.StringFieldUpdateOperationsInput | string;
    posterUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    backdropUrl?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    voteAverage?: Prisma.FloatFieldUpdateOperationsInput | number;
    voteCount?: Prisma.IntFieldUpdateOperationsInput | number;
    popularity?: Prisma.FloatFieldUpdateOperationsInput | number;
    releaseDate?: Prisma.NullableStringFieldUpdateOperationsInput | string | null;
    originalLanguage?: Prisma.StringFieldUpdateOperationsInput | string;
    adult?: Prisma.BoolFieldUpdateOperationsInput | boolean;
    genreIds?: Prisma.WatchlistItemUpdategenreIdsInput | number[];
    createdAt?: Prisma.DateTimeFieldUpdateOperationsInput | Date | string;
};
export type IntNullableListFilter<$PrismaModel = never> = {
    equals?: number[] | Prisma.ListIntFieldRefInput<$PrismaModel> | null;
    has?: number | Prisma.IntFieldRefInput<$PrismaModel> | null;
    hasEvery?: number[] | Prisma.ListIntFieldRefInput<$PrismaModel>;
    hasSome?: number[] | Prisma.ListIntFieldRefInput<$PrismaModel>;
    isEmpty?: boolean;
};
export type WatchlistItemTmdbIdMediaTypeCompoundUniqueInput = {
    tmdbId: number;
    mediaType: string;
};
export type WatchlistItemCountOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    mediaType?: Prisma.SortOrder;
    title?: Prisma.SortOrder;
    overview?: Prisma.SortOrder;
    posterUrl?: Prisma.SortOrder;
    backdropUrl?: Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    releaseDate?: Prisma.SortOrder;
    originalLanguage?: Prisma.SortOrder;
    adult?: Prisma.SortOrder;
    genreIds?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WatchlistItemAvgOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    genreIds?: Prisma.SortOrder;
};
export type WatchlistItemMaxOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    mediaType?: Prisma.SortOrder;
    title?: Prisma.SortOrder;
    overview?: Prisma.SortOrder;
    posterUrl?: Prisma.SortOrder;
    backdropUrl?: Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    releaseDate?: Prisma.SortOrder;
    originalLanguage?: Prisma.SortOrder;
    adult?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WatchlistItemMinOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    mediaType?: Prisma.SortOrder;
    title?: Prisma.SortOrder;
    overview?: Prisma.SortOrder;
    posterUrl?: Prisma.SortOrder;
    backdropUrl?: Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    releaseDate?: Prisma.SortOrder;
    originalLanguage?: Prisma.SortOrder;
    adult?: Prisma.SortOrder;
    createdAt?: Prisma.SortOrder;
};
export type WatchlistItemSumOrderByAggregateInput = {
    id?: Prisma.SortOrder;
    tmdbId?: Prisma.SortOrder;
    voteAverage?: Prisma.SortOrder;
    voteCount?: Prisma.SortOrder;
    popularity?: Prisma.SortOrder;
    genreIds?: Prisma.SortOrder;
};
export type WatchlistItemCreategenreIdsInput = {
    set: number[];
};
export type FloatFieldUpdateOperationsInput = {
    set?: number;
    increment?: number;
    decrement?: number;
    multiply?: number;
    divide?: number;
};
export type WatchlistItemUpdategenreIdsInput = {
    set?: number[];
    push?: number | number[];
};
export type WatchlistItemSelect<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    tmdbId?: boolean;
    mediaType?: boolean;
    title?: boolean;
    overview?: boolean;
    posterUrl?: boolean;
    backdropUrl?: boolean;
    voteAverage?: boolean;
    voteCount?: boolean;
    popularity?: boolean;
    releaseDate?: boolean;
    originalLanguage?: boolean;
    adult?: boolean;
    genreIds?: boolean;
    createdAt?: boolean;
}, ExtArgs["result"]["watchlistItem"]>;
export type WatchlistItemSelectCreateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    tmdbId?: boolean;
    mediaType?: boolean;
    title?: boolean;
    overview?: boolean;
    posterUrl?: boolean;
    backdropUrl?: boolean;
    voteAverage?: boolean;
    voteCount?: boolean;
    popularity?: boolean;
    releaseDate?: boolean;
    originalLanguage?: boolean;
    adult?: boolean;
    genreIds?: boolean;
    createdAt?: boolean;
}, ExtArgs["result"]["watchlistItem"]>;
export type WatchlistItemSelectUpdateManyAndReturn<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetSelect<{
    id?: boolean;
    tmdbId?: boolean;
    mediaType?: boolean;
    title?: boolean;
    overview?: boolean;
    posterUrl?: boolean;
    backdropUrl?: boolean;
    voteAverage?: boolean;
    voteCount?: boolean;
    popularity?: boolean;
    releaseDate?: boolean;
    originalLanguage?: boolean;
    adult?: boolean;
    genreIds?: boolean;
    createdAt?: boolean;
}, ExtArgs["result"]["watchlistItem"]>;
export type WatchlistItemSelectScalar = {
    id?: boolean;
    tmdbId?: boolean;
    mediaType?: boolean;
    title?: boolean;
    overview?: boolean;
    posterUrl?: boolean;
    backdropUrl?: boolean;
    voteAverage?: boolean;
    voteCount?: boolean;
    popularity?: boolean;
    releaseDate?: boolean;
    originalLanguage?: boolean;
    adult?: boolean;
    genreIds?: boolean;
    createdAt?: boolean;
};
export type WatchlistItemOmit<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = runtime.Types.Extensions.GetOmit<"id" | "tmdbId" | "mediaType" | "title" | "overview" | "posterUrl" | "backdropUrl" | "voteAverage" | "voteCount" | "popularity" | "releaseDate" | "originalLanguage" | "adult" | "genreIds" | "createdAt", ExtArgs["result"]["watchlistItem"]>;
export type $WatchlistItemPayload<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    name: "WatchlistItem";
    objects: {};
    scalars: runtime.Types.Extensions.GetPayloadResult<{
        id: number;
        tmdbId: number;
        mediaType: string;
        title: string;
        overview: string;
        posterUrl: string | null;
        backdropUrl: string | null;
        voteAverage: number;
        voteCount: number;
        popularity: number;
        releaseDate: string | null;
        originalLanguage: string;
        adult: boolean;
        genreIds: number[];
        createdAt: Date;
    }, ExtArgs["result"]["watchlistItem"]>;
    composites: {};
};
export type WatchlistItemGetPayload<S extends boolean | null | undefined | WatchlistItemDefaultArgs> = runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload, S>;
export type WatchlistItemCountArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = Omit<WatchlistItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
    select?: WatchlistItemCountAggregateInputType | true;
};
export interface WatchlistItemDelegate<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: {
        types: Prisma.TypeMap<ExtArgs>['model']['WatchlistItem'];
        meta: {
            name: 'WatchlistItem';
        };
    };
    findUnique<T extends WatchlistItemFindUniqueArgs>(args: Prisma.SelectSubset<T, WatchlistItemFindUniqueArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findUniqueOrThrow<T extends WatchlistItemFindUniqueOrThrowArgs>(args: Prisma.SelectSubset<T, WatchlistItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findFirst<T extends WatchlistItemFindFirstArgs>(args?: Prisma.SelectSubset<T, WatchlistItemFindFirstArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>;
    findFirstOrThrow<T extends WatchlistItemFindFirstOrThrowArgs>(args?: Prisma.SelectSubset<T, WatchlistItemFindFirstOrThrowArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    findMany<T extends WatchlistItemFindManyArgs>(args?: Prisma.SelectSubset<T, WatchlistItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>;
    create<T extends WatchlistItemCreateArgs>(args: Prisma.SelectSubset<T, WatchlistItemCreateArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    createMany<T extends WatchlistItemCreateManyArgs>(args?: Prisma.SelectSubset<T, WatchlistItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    createManyAndReturn<T extends WatchlistItemCreateManyAndReturnArgs>(args?: Prisma.SelectSubset<T, WatchlistItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>;
    delete<T extends WatchlistItemDeleteArgs>(args: Prisma.SelectSubset<T, WatchlistItemDeleteArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    update<T extends WatchlistItemUpdateArgs>(args: Prisma.SelectSubset<T, WatchlistItemUpdateArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    deleteMany<T extends WatchlistItemDeleteManyArgs>(args?: Prisma.SelectSubset<T, WatchlistItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateMany<T extends WatchlistItemUpdateManyArgs>(args: Prisma.SelectSubset<T, WatchlistItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<Prisma.BatchPayload>;
    updateManyAndReturn<T extends WatchlistItemUpdateManyAndReturnArgs>(args: Prisma.SelectSubset<T, WatchlistItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>;
    upsert<T extends WatchlistItemUpsertArgs>(args: Prisma.SelectSubset<T, WatchlistItemUpsertArgs<ExtArgs>>): Prisma.Prisma__WatchlistItemClient<runtime.Types.Result.GetResult<Prisma.$WatchlistItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>;
    count<T extends WatchlistItemCountArgs>(args?: Prisma.Subset<T, WatchlistItemCountArgs>): Prisma.PrismaPromise<T extends runtime.Types.Utils.Record<'select', any> ? T['select'] extends true ? number : Prisma.GetScalarType<T['select'], WatchlistItemCountAggregateOutputType> : number>;
    aggregate<T extends WatchlistItemAggregateArgs>(args: Prisma.Subset<T, WatchlistItemAggregateArgs>): Prisma.PrismaPromise<GetWatchlistItemAggregateType<T>>;
    groupBy<T extends WatchlistItemGroupByArgs, HasSelectOrTake extends Prisma.Or<Prisma.Extends<'skip', Prisma.Keys<T>>, Prisma.Extends<'take', Prisma.Keys<T>>>, OrderByArg extends Prisma.True extends HasSelectOrTake ? {
        orderBy: WatchlistItemGroupByArgs['orderBy'];
    } : {
        orderBy?: WatchlistItemGroupByArgs['orderBy'];
    }, OrderFields extends Prisma.ExcludeUnderscoreKeys<Prisma.Keys<Prisma.MaybeTupleToUnion<T['orderBy']>>>, ByFields extends Prisma.MaybeTupleToUnion<T['by']>, ByValid extends Prisma.Has<ByFields, OrderFields>, HavingFields extends Prisma.GetHavingFields<T['having']>, HavingValid extends Prisma.Has<ByFields, HavingFields>, ByEmpty extends T['by'] extends never[] ? Prisma.True : Prisma.False, InputErrors extends ByEmpty extends Prisma.True ? `Error: "by" must not be empty.` : HavingValid extends Prisma.False ? {
        [P in HavingFields]: P extends ByFields ? never : P extends string ? `Error: Field "${P}" used in "having" needs to be provided in "by".` : [
            Error,
            'Field ',
            P,
            ` in "having" needs to be provided in "by"`
        ];
    }[HavingFields] : 'take' extends Prisma.Keys<T> ? 'orderBy' extends Prisma.Keys<T> ? ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields] : 'Error: If you provide "take", you also need to provide "orderBy"' : 'skip' extends Prisma.Keys<T> ? 'orderBy' extends Prisma.Keys<T> ? ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields] : 'Error: If you provide "skip", you also need to provide "orderBy"' : ByValid extends Prisma.True ? {} : {
        [P in OrderFields]: P extends ByFields ? never : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`;
    }[OrderFields]>(args: Prisma.SubsetIntersection<T, WatchlistItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetWatchlistItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>;
    readonly fields: WatchlistItemFieldRefs;
}
export interface Prisma__WatchlistItemClient<T, Null = never, ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise";
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): runtime.Types.Utils.JsPromise<TResult1 | TResult2>;
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): runtime.Types.Utils.JsPromise<T | TResult>;
    finally(onfinally?: (() => void) | undefined | null): runtime.Types.Utils.JsPromise<T>;
}
export interface WatchlistItemFieldRefs {
    readonly id: Prisma.FieldRef<"WatchlistItem", 'Int'>;
    readonly tmdbId: Prisma.FieldRef<"WatchlistItem", 'Int'>;
    readonly mediaType: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly title: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly overview: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly posterUrl: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly backdropUrl: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly voteAverage: Prisma.FieldRef<"WatchlistItem", 'Float'>;
    readonly voteCount: Prisma.FieldRef<"WatchlistItem", 'Int'>;
    readonly popularity: Prisma.FieldRef<"WatchlistItem", 'Float'>;
    readonly releaseDate: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly originalLanguage: Prisma.FieldRef<"WatchlistItem", 'String'>;
    readonly adult: Prisma.FieldRef<"WatchlistItem", 'Boolean'>;
    readonly genreIds: Prisma.FieldRef<"WatchlistItem", 'Int[]'>;
    readonly createdAt: Prisma.FieldRef<"WatchlistItem", 'DateTime'>;
}
export type WatchlistItemFindUniqueArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where: Prisma.WatchlistItemWhereUniqueInput;
};
export type WatchlistItemFindUniqueOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where: Prisma.WatchlistItemWhereUniqueInput;
};
export type WatchlistItemFindFirstArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where?: Prisma.WatchlistItemWhereInput;
    orderBy?: Prisma.WatchlistItemOrderByWithRelationInput | Prisma.WatchlistItemOrderByWithRelationInput[];
    cursor?: Prisma.WatchlistItemWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WatchlistItemScalarFieldEnum | Prisma.WatchlistItemScalarFieldEnum[];
};
export type WatchlistItemFindFirstOrThrowArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where?: Prisma.WatchlistItemWhereInput;
    orderBy?: Prisma.WatchlistItemOrderByWithRelationInput | Prisma.WatchlistItemOrderByWithRelationInput[];
    cursor?: Prisma.WatchlistItemWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WatchlistItemScalarFieldEnum | Prisma.WatchlistItemScalarFieldEnum[];
};
export type WatchlistItemFindManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where?: Prisma.WatchlistItemWhereInput;
    orderBy?: Prisma.WatchlistItemOrderByWithRelationInput | Prisma.WatchlistItemOrderByWithRelationInput[];
    cursor?: Prisma.WatchlistItemWhereUniqueInput;
    take?: number;
    skip?: number;
    distinct?: Prisma.WatchlistItemScalarFieldEnum | Prisma.WatchlistItemScalarFieldEnum[];
};
export type WatchlistItemCreateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WatchlistItemCreateInput, Prisma.WatchlistItemUncheckedCreateInput>;
};
export type WatchlistItemCreateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.WatchlistItemCreateManyInput | Prisma.WatchlistItemCreateManyInput[];
    skipDuplicates?: boolean;
};
export type WatchlistItemCreateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelectCreateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    data: Prisma.WatchlistItemCreateManyInput | Prisma.WatchlistItemCreateManyInput[];
    skipDuplicates?: boolean;
};
export type WatchlistItemUpdateArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WatchlistItemUpdateInput, Prisma.WatchlistItemUncheckedUpdateInput>;
    where: Prisma.WatchlistItemWhereUniqueInput;
};
export type WatchlistItemUpdateManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    data: Prisma.XOR<Prisma.WatchlistItemUpdateManyMutationInput, Prisma.WatchlistItemUncheckedUpdateManyInput>;
    where?: Prisma.WatchlistItemWhereInput;
    limit?: number;
};
export type WatchlistItemUpdateManyAndReturnArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelectUpdateManyAndReturn<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    data: Prisma.XOR<Prisma.WatchlistItemUpdateManyMutationInput, Prisma.WatchlistItemUncheckedUpdateManyInput>;
    where?: Prisma.WatchlistItemWhereInput;
    limit?: number;
};
export type WatchlistItemUpsertArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where: Prisma.WatchlistItemWhereUniqueInput;
    create: Prisma.XOR<Prisma.WatchlistItemCreateInput, Prisma.WatchlistItemUncheckedCreateInput>;
    update: Prisma.XOR<Prisma.WatchlistItemUpdateInput, Prisma.WatchlistItemUncheckedUpdateInput>;
};
export type WatchlistItemDeleteArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
    where: Prisma.WatchlistItemWhereUniqueInput;
};
export type WatchlistItemDeleteManyArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    where?: Prisma.WatchlistItemWhereInput;
    limit?: number;
};
export type WatchlistItemDefaultArgs<ExtArgs extends runtime.Types.Extensions.InternalArgs = runtime.Types.Extensions.DefaultArgs> = {
    select?: Prisma.WatchlistItemSelect<ExtArgs> | null;
    omit?: Prisma.WatchlistItemOmit<ExtArgs> | null;
};
export {};
//# sourceMappingURL=WatchlistItem.d.ts.map