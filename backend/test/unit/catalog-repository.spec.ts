import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '@/generated/client.js';
import type { Tx } from '@/platform/db/tx-context.js';
import type { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { PrismaCatalogRepository } from '@/modules/catalog/infrastructure/repositories/prisma-catalog.repository.js';
import { SearchFoodsHandler } from '@/modules/catalog/application/queries/search-foods.handler.js';
import { SearchFoodsQuery } from '@/modules/catalog/application/queries/search-foods.query.js';
import type { CatalogRepository } from '@/modules/catalog/domain/ports/catalog.repository.js';

const id = (n: number) => `019a0000-0000-7000-8000-00000000000${n}`;
const food = (n: number, name = `Food ${n}`) => ({
  id: id(n), name, defaultUnit: 'GRAM', gramsPerPiece: null, densityGPerMl: null,
  category: { id: 'category-id', code: 'GRAINS', name: 'Grains' },
  aliases: [{ id: `alias-${n}`, alias: '\u0623\u0631\u0632', isPrimary: true, language: { code: 'ar' } }],
  nutrition: null,
});
const cursor = (text: string) => Buffer.from(text).toString('base64url');

describe('PrismaCatalogRepository', () => {
  it('lists the catalog in id order with one eager-loaded page when there is no search term', async () => {
    const findMany = vi.fn().mockResolvedValue([food(1), food(2)]);
    const db = { food: { findMany } } as unknown as Tx;
    const result = await new PrismaCatalogRepository().list(db, 1, id(0));
    expect(findMany).toHaveBeenCalledWith({
      where: { archivedAt: null, id: { gt: id(0) } },
      orderBy: { id: 'asc' },
      take: 2,
      include: expect.objectContaining({ category: expect.any(Object), aliases: expect.any(Object), nutrition: expect.any(Object) }),
    });
    expect(result.nodes.map(node => node.id)).toEqual([id(1)]);
    expect(result.nodes[0]?.aliases[0]).toMatchObject({ alias: '\u0623\u0631\u0632', languageCode: 'ar' });
    expect(result).toMatchObject({ hasNextPage: true, endCursor: id(1) });
  });

  it('ranks with one parameterized query, then loads details by id in rank order', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ id: id(3), rank: 0 }, { id: id(1), rank: 2 }, { id: id(2), rank: 3 }]);
    const findMany = vi.fn().mockResolvedValue([food(1), food(2), food(3)]);
    const db = { $queryRaw: queryRaw, food: { findMany } } as unknown as Tx;
    const needle = "rice's 50%_off\\";
    const result = await new PrismaCatalogRepository().searchRanked(db, needle, 2, { rank: 0, id: id(0) });

    const sql = queryRaw.mock.calls[0]![0] as Prisma.Sql;
    // User input only ever travels as bound values, never inside the SQL text.
    expect(sql.text).not.toContain('rice');
    expect(sql.text).not.toContain('50');
    expect(sql.values).toEqual(expect.arrayContaining([
      needle,
      "rice's 50\\%\\_off\\\\%",
      "%rice's 50\\%\\_off\\\\%",
      "% rice s 50\\%\\_off\\\\%",
      0, id(0), 3,
    ]));
    expect(sql.text).toMatch(/ORDER BY r\.rank, r\."id"/);
    expect(sql.text).toMatch(/\(r\.rank, r\."id"\) > \(\$\d+::int, \$\d+::uuid\)/);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: [id(3), id(1)] }, archivedAt: null } }));
    expect(result.nodes.map(node => node.id)).toEqual([id(3), id(1)]);
    expect(result).toMatchObject({ hasNextPage: true, end: { rank: 2, id: id(1) } });
  });

  it('starts from the top without a cursor, skips a food archived between reads, and loads nothing for no match', async () => {
    const queryRaw = vi.fn().mockResolvedValueOnce([{ id: id(1), rank: 1 }, { id: id(2), rank: 3 }]).mockResolvedValueOnce([]);
    const findMany = vi.fn().mockResolvedValue([food(2)]);
    const db = { $queryRaw: queryRaw, food: { findMany } } as unknown as Tx;
    const repository = new PrismaCatalogRepository();
    const page = await repository.searchRanked(db, 'rice', 5, undefined);
    expect((queryRaw.mock.calls[0]![0] as Prisma.Sql).text).not.toMatch(/\(r\.rank, r\."id"\) >/);
    expect(page).toMatchObject({ hasNextPage: false, end: { rank: 3, id: id(2) } });
    expect(page.nodes.map(node => node.id)).toEqual([id(2)]);
    expect(await repository.searchRanked(db, 'zzz', 5, undefined)).toEqual({ nodes: [], hasNextPage: false, end: null });
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it('passes no word patterns when the query has no words, so word-prefix ranking cannot match', async () => {
    const queryRaw = vi.fn().mockResolvedValue([]);
    const db = { $queryRaw: queryRaw, food: { findMany: vi.fn() } } as unknown as Tx;
    await new PrismaCatalogRepository().searchRanked(db, '-', 20, undefined);
    const values = (queryRaw.mock.calls[0]![0] as Prisma.Sql).values;
    expect(values.filter(value => value === null)).toHaveLength(2);
  });
});

describe('SearchFoodsHandler cursors', () => {
  const setup = () => {
    const repo = {
      list: vi.fn().mockResolvedValue({ nodes: [], hasNextPage: true, endCursor: id(4) }),
      searchRanked: vi.fn().mockResolvedValue({ nodes: [], hasNextPage: true, end: { rank: 2, id: id(5) } }),
      findById: vi.fn(),
    } satisfies CatalogRepository;
    const handler = new SearchFoodsHandler({ db: 'db' } as unknown as TransactionRunner, repo);
    return { repo, handler };
  };

  it('keeps the id-only cursor and id order when there is no search term, or it normalizes to nothing', async () => {
    const { repo, handler } = setup();
    for (const search of [undefined, '', '   ', '\u064E\u0640']) {
      const result = await handler.execute(new SearchFoodsQuery(search, 20, cursor(id(1))));
      expect(result.endCursor).toBe(cursor(id(4)));
    }
    expect(repo.list).toHaveBeenCalledWith('db', 20, id(1));
    expect(repo.searchRanked).not.toHaveBeenCalled();
  });

  it('normalizes the search term and round-trips an opaque (rank, id) cursor', async () => {
    const { repo, handler } = setup();
    const first = await handler.execute(new SearchFoodsQuery('  \u0642\u0647\u0648\u0629 ', 20, undefined));
    expect(repo.searchRanked).toHaveBeenLastCalledWith('db', '\u0642\u0647\u0648\u0647', 20, undefined);
    expect(first.endCursor).toBe(cursor(`2:${id(5)}`));
    await handler.execute(new SearchFoodsQuery('\u0642\u0647\u0648\u0629', 20, first.endCursor!));
    expect(repo.searchRanked).toHaveBeenLastCalledWith('db', '\u0642\u0647\u0648\u0647', 20, { rank: 2, id: id(5) });
  });

  it('rejects old id-only cursors in a search, ranked cursors without one, and tampered cursors', async () => {
    const { handler } = setup();
    const invalid = { code: 'INVALID_CURSOR' };
    await expect(handler.execute(new SearchFoodsQuery('rice', 20, cursor(id(1))))).rejects.toMatchObject(invalid);
    await expect(handler.execute(new SearchFoodsQuery(undefined, 20, cursor(`1:${id(1)}`)))).rejects.toMatchObject(invalid);
    for (const bad of [cursor(`4:${id(1)}`), cursor(`1:${id(1)}:x`), cursor('1:not-a-uuid'), `${cursor(`1:${id(1)}`)}=`, 'not base64!']) {
      await expect(handler.execute(new SearchFoodsQuery('rice', 20, bad)), bad).rejects.toMatchObject(invalid);
    }
  });
});
