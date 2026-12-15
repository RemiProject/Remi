import { Injectable } from '@nestjs/common';
import { Prisma } from '@/generated/client.js';
import type { Tx } from '@/platform/db/tx-context.js';
import type { CatalogRepository } from '@/modules/catalog/domain/ports/catalog.repository.js';
import type { FoodConnection, FoodRow, FoodSearchPosition, RankedFoodPage } from '@/modules/catalog/domain/food.types.js';
import {
  SEARCH_ARABIC_ARTICLE, SEARCH_TRANSLATE_FROM, SEARCH_TRANSLATE_TO, SEARCH_WHITESPACE_PATTERN, SEARCH_WORD_SEPARATORS,
  catalogSearchWords, escapeLikePattern,
} from '@/modules/catalog/domain/search-text.js';

/**
 * SQL twin of normalizeCatalogSearch, applied to text that already went through normalize_food_alias
 * (FoodAlias.aliasNormalized, or normalize_food_alias(Food.name)). Every constant is a bound parameter.
 * Exported so the integration suite checks this exact SQL against the TypeScript normalizer.
 */
export function catalogSearchFoldSql(normalized: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`btrim(regexp_replace(translate(${normalized}, ${SEARCH_TRANSLATE_FROM}::text, ${SEARCH_TRANSLATE_TO}::text), ${SEARCH_WHITESPACE_PATTERN}::text, ' ', 'g'), ' ')`;
}

const WORD_SEPARATOR_SPACES = ' '.repeat(SEARCH_WORD_SEPARATORS.length);

@Injectable()
export class PrismaCatalogRepository implements CatalogRepository {
  async list(db: Tx, first: number, afterId: string | undefined): Promise<FoodConnection> {
    const rows = await db.food.findMany({
      where: { archivedAt: null, ...(afterId ? { id: { gt: afterId } } : {}) },
      orderBy: { id: 'asc' },
      take: first + 1,
      include: foodDetails,
    });
    const hasNextPage = rows.length > first;
    const page = rows.slice(0, first).map(mapFood);
    return { nodes: page, hasNextPage, endCursor: page.length ? page[page.length - 1]!.id : null };
  }

  /**
   * Ranks every active food by its best label (the English name and every alias, in any language):
   * 0 exact, 1 prefix, 2 word prefix (also after the Arabic article), 3 contains. Pages continue after (rank, id).
   * The search key and every pattern are bound parameters; LIKE wildcards in the key are escaped.
   */
  async searchRanked(db: Tx, needle: string, first: number, after: FoodSearchPosition | undefined): Promise<RankedFoodPage> {
    const pageSize = Math.max(first, 0);
    const like = escapeLikePattern(needle);
    const words = catalogSearchWords(needle);
    const wordLike = words ? `% ${escapeLikePattern(words)}%` : null;
    const articleLike = words ? `% ${SEARCH_ARABIC_ARTICLE}${escapeLikePattern(words)}%` : null;
    const wordForm = Prisma.sql`(' ' || translate(l.label, ${SEARCH_WORD_SEPARATORS}::text, ${WORD_SEPARATOR_SPACES}::text))`;
    const ranked = await db.$queryRaw<Array<{ id: string; rank: number }>>(Prisma.sql`
      WITH labels AS (
        SELECT f."id", ${catalogSearchFoldSql(Prisma.sql`normalize_food_alias(f."name")`)} AS label
        FROM "Food" f WHERE f."archivedAt" IS NULL
        UNION ALL
        SELECT a."foodId", ${catalogSearchFoldSql(Prisma.sql`a."aliasNormalized"`)}
        FROM "FoodAlias" a JOIN "Food" f ON f."id" = a."foodId"
        WHERE f."archivedAt" IS NULL AND a."aliasNormalized" IS NOT NULL
      ), ranked AS (
        SELECT l."id", min(CASE
          WHEN l.label = ${needle}::text THEN 0
          WHEN l.label LIKE ${`${like}%`}::text THEN 1
          WHEN ${wordForm} LIKE ${wordLike}::text OR ${wordForm} LIKE ${articleLike}::text THEN 2
          WHEN l.label LIKE ${`%${like}%`}::text THEN 3
        END)::int AS rank
        FROM labels l GROUP BY l."id"
      )
      SELECT r."id"::text AS id, r.rank FROM ranked r
      WHERE r.rank IS NOT NULL${after ? Prisma.sql` AND (r.rank, r."id") > (${after.rank}::int, ${after.id}::uuid)` : Prisma.empty}
      ORDER BY r.rank, r."id"
      LIMIT ${pageSize + 1}::int`);
    const hasNextPage = ranked.length > pageSize;
    const positions = ranked.slice(0, pageSize).map(row => ({ rank: Number(row.rank), id: row.id }));
    const rows = positions.length
      ? await db.food.findMany({ where: { id: { in: positions.map(position => position.id) }, archivedAt: null }, include: foodDetails })
      : [];
    const byId = new Map(rows.map(row => [row.id, row]));
    // Keep the rank order; a food archived between the two reads is skipped, and the cursor still moves past it.
    const nodes = positions.flatMap(position => (byId.has(position.id) ? [mapFood(byId.get(position.id))] : []));
    return { nodes, hasNextPage, end: positions.at(-1) ?? null };
  }

  async findById(db: Tx, id: string): Promise<FoodRow | null> {
    const row = await db.food.findFirst({ where: { id, archivedAt: null }, include: foodDetails });
    return row ? mapFood(row) : null;
  }
}

const foodDetails = {
  shelfLife: true,
  category: { select: { id: true, code: true, name: true } },
  aliases: { select: { id: true, alias: true, isPrimary: true, language: { select: { code: true } } }, orderBy: [{ languageId: 'asc' }, { isPrimary: 'desc' }] },
  nutrition: { select: { caloriesPer100g: true, proteinG: true, carbsG: true, fatG: true, fiberG: true, sugarG: true, sodiumMg: true } },
} satisfies Prisma.FoodInclude;

function mapFood(row: any): FoodRow {
  return { ...row, aliases: row.aliases.map((alias: any) => ({ ...alias, languageCode: alias.language.code })) } as FoodRow;
}
