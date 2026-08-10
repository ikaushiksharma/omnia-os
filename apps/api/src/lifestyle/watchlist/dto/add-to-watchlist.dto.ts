import { Transform } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString
} from 'class-validator'
import { MediaType } from './search-watchlist.dto'
import { WatchItemStatus } from './update-watchlist-item-status.dto'

export class AddToWatchlistDto {
  @IsInt()
  declare tmdbId: number

  @IsEnum(MediaType)
  declare mediaType: MediaType

  @IsString()
  @IsNotEmpty()
  declare title: string

  @IsString()
  declare overview: string

  @IsOptional()
  @IsString()
  posterUrl?: string | null

  @IsOptional()
  @IsString()
  backdropUrl?: string | null

  @IsNumber()
  declare voteAverage: number

  @IsInt()
  declare voteCount: number

  @IsNumber()
  declare popularity: number

  @IsOptional()
  @IsString()
  releaseDate?: string | null

  @IsString()
  declare originalLanguage: string

  @IsBoolean()
  declare adult: boolean

  @IsArray()
  @IsInt({ each: true })
  declare genreIds: number[]

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  watchlistIds?: string[]

  @IsOptional()
  @IsEnum(WatchItemStatus)
  status?: WatchItemStatus
}
