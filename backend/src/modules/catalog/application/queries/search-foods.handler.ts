import { Inject, Injectable } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { CATALOG_REPOSITORY, type CatalogRepository } from '@/modules/catalog/domain/ports/catalog.repository.js';
import { normalizeCatalogSearch } from '@/modules/catalog/domain/search-text.js';
import { DomainError } from '@/shared/domain-error.js';
import { GetFoodQuery, SearchFoodsQuery } from './search-foods.query.js';
import type { FoodConnection, FoodRow, FoodSearchPosition } from '@/modules/catalog/domain/food.types.js';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const ID_CURSOR = new RegExp(`^${UUID}$`, 'i');
const RANKED_CURSOR = new RegExp(`^([0-3]):(${UUID})$`, 'i');
const invalidCursor = () => new DomainError('INVALID_CURSOR', 'The foods cursor is invalid.');

// No search term: the cursor is the last food id, exactly as before ranked search.
const encodeCursor = (id: string) => Buffer.from(id).toString('base64url');

function decodeCursor(cursor: string): string {
  const id = Buffer.from(cursor, 'base64url').toString('utf8');
  if (!ID_CURSOR.test(id)) throw invalidCursor();
  return id;
}

// Search term: the cursor is the last (rank, id). Still an opaque string to clients; an id-only cursor is rejected.
const encodeRankedCursor = ({ rank, id }: FoodSearchPosition) => Buffer.from(`${rank}:${id}`).toString('base64url');

function decodeRankedCursor(cursor: string): FoodSearchPosition {
  const match = RANKED_CURSOR.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
  if (!match) throw invalidCursor();
  const position = { rank: Number(match[1]), id: match[2]! };
  if (encodeRankedCursor(position) !== cursor) throw invalidCursor();
  return position;
}

@QueryHandler(SearchFoodsQuery)
@Injectable()
export class SearchFoodsHandler implements IQueryHandler<SearchFoodsQuery> {
  constructor(
    private readonly tx: TransactionRunner,
    @Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository,
  ) {}

  /**
   * A search term matches the English name and every alias in any language, whatever the app language,
   * after the same folding as the mobile app (see normalizeCatalogSearch), best match first.
   * A term that normalizes to nothing (spaces, marks only) lists the catalog as with no term.
   */
  async execute(query: SearchFoodsQuery): Promise<FoodConnection> {
    const needle = normalizeCatalogSearch(query.search ?? '');
    if (!needle) {
      const connection = await this.repo.list(this.tx.db, query.first, query.after ? decodeCursor(query.after) : undefined);
      return { ...connection, endCursor: connection.endCursor ? encodeCursor(connection.endCursor) : null };
    }
    const page = await this.repo.searchRanked(this.tx.db, needle, query.first, query.after ? decodeRankedCursor(query.after) : undefined);
    return { nodes: page.nodes, hasNextPage: page.hasNextPage, endCursor: page.end ? encodeRankedCursor(page.end) : null };
  }
}

@QueryHandler(GetFoodQuery)
@Injectable()
export class GetFoodHandler implements IQueryHandler<GetFoodQuery> {
  constructor(
    private readonly tx: TransactionRunner,
    @Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository,
  ) {}

  execute({ id }: GetFoodQuery): Promise<FoodRow | null> {
    return this.repo.findById(this.tx.db, id);
  }
}
