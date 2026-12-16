import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))
const migrationsDirectory = resolve(repositoryRoot, 'supabase/migrations')

const userId = 'c0a80101-0000-4000-8000-000000000001'
const otherUserId = 'c0a80101-0000-4000-8000-000000000002'
const adminUserId = 'c0a80101-0000-4000-8000-000000000003'

async function createDatabase() {
  const database = new PGlite()
  await database.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid
      language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.jwt() returns jsonb
      language sql stable
      as $$ select coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb $$;
    create schema storage;
    create table storage.buckets (
      id text primary key,
      name text not null,
      public boolean not null default false,
      file_size_limit bigint,
      allowed_mime_types text[]
    );
    create table storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text not null references storage.buckets(id),
      name text not null
    );
    create function storage.foldername(name text) returns text[]
      language sql immutable
      as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
    grant usage on schema storage to authenticated;
    grant select, insert, delete on storage.objects to authenticated;
    grant usage on schema storage to anon;
    grant select, insert, delete on storage.objects to anon;
    insert into auth.users (id) values ('${userId}'), ('${otherUserId}'), ('${adminUserId}');
  `)
  const migrationFiles = (await readdir(migrationsDirectory)).filter((file) => file.endsWith('.sql')).sort()
  for (const migrationFile of migrationFiles) {
    await database.exec(await readFile(resolve(migrationsDirectory, migrationFile), 'utf8'))
  }
  return database
}

test('reports migration applies and enforces report constraints and creator access', async () => {
  const database = await createDatabase()

  try {
    await database.exec('set role authenticated')
    await database.exec(`select set_config('request.jwt.claim.sub', '${userId}', false)`)

    const lostReport = await database.query(`
      insert into public.reports (
        report_type, title, description, latitude, longitude, radius_m, creator_id
      ) values ('lost', 'Lost keys', 'Blue key ring', 40.7, -74, 250, '${userId}')
      returning id
    `)
    assert.equal(lostReport.rows.length, 1)

    const foundReport = await database.query(`
      insert into public.reports (
        report_type, title, description, latitude, longitude, creator_id
      ) values ('found', 'Found keys', 'At the front desk', 40.7, -74, '${userId}')
      returning id
    `)
    assert.equal(foundReport.rows.length, 1)

    const reports = await database.query('select report_type from public.reports')
    assert.equal(reports.rows.length, 2)

    const invalidReports = [
      `insert into public.reports (report_type, title, description, latitude, longitude, radius_m, creator_id) values ('lost', 'Lost', 'Details', 40, -74, 0, '${userId}')`,
      `insert into public.reports (report_type, title, description, latitude, longitude, radius_m, creator_id) values ('found', 'Found', 'Details', 40, -74, 20, '${userId}')`,
      `insert into public.reports (report_type, title, description, latitude, longitude, radius_m, creator_id) values ('found', 'Found', 'Details', 91, -74, null, '${userId}')`,
      `insert into public.reports (report_type, title, description, latitude, longitude, radius_m, creator_id) values ('found', ' ', 'Details', 40, -74, null, '${userId}')`,
      `insert into public.reports (report_type, title, description, latitude, longitude, creator_id) values ('found', 'Other user', 'Details', 40, -74, '${otherUserId}')`,
    ]

    for (const statement of invalidReports) {
      await assert.rejects(database.query(statement))
    }

    const visibleReports = await database.query('select count(*)::int as count from public.reports')
    assert.equal(visibleReports.rows[0].count, 2)
  } finally {
    await database.close()
  }
})

test('photo bucket is private and enforces authenticated access and owner-scoped paths', async () => {
  const database = await createDatabase()

  try {
    const bucket = await database.query(`
      select public, file_size_limit, allowed_mime_types
      from storage.buckets
      where id = 'report-photos'
    `)
    assert.deepEqual(bucket.rows[0], {
      public: false,
      file_size_limit: 5242880,
      allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'],
    })

    await database.exec('set role authenticated')
    await database.exec(`select set_config('request.jwt.claim.sub', '${userId}', false)`)
    await database.query(`
      insert into storage.objects (bucket_id, name)
      values ('report-photos', '${userId}/photo.jpg')
    `)

    await database.exec(`select set_config('request.jwt.claim.sub', '${otherUserId}', false)`)
    await assert.rejects(
      database.query(`
        insert into storage.objects (bucket_id, name)
        values ('report-photos', '${userId}/another-photo.jpg')
      `),
      (error) => error.code === '42501',
    )

    const visiblePhotos = await database.query('select count(*)::int as count from storage.objects')
    assert.equal(visiblePhotos.rows[0].count, 1)

    const deletedPhotos = await database.query(`
      delete from storage.objects
      where bucket_id = 'report-photos' and name = '${userId}/photo.jpg'
      returning id
    `)
    assert.equal(deletedPhotos.rows.length, 0)

    await database.query(`
      insert into storage.objects (bucket_id, name)
      values ('report-photos', '${otherUserId}/photo.jpg')
    `)

    await database.exec('set role anon')
    const anonymousPhotos = await database.query('select count(*)::int as count from storage.objects')
    assert.equal(anonymousPhotos.rows[0].count, 0)
    await assert.rejects(
      database.query(`
        insert into storage.objects (bucket_id, name)
        values ('report-photos', '${userId}/anonymous-photo.jpg')
      `),
      (error) => error.code === '42501',
    )
  } finally {
    await database.close()
  }
})

test('only the designated administrator can delete reports and photos', async () => {
  const database = await createDatabase()

  try {
    await database.exec('set role authenticated')
    await database.exec(`select set_config('request.jwt.claim.sub', '${userId}', false)`)
    await database.exec(`select set_config('request.jwt.claims', '{"email":"user@example.com"}', false)`)

    const inserted = await database.query(`
      insert into public.reports (
        report_type, title, description, latitude, longitude, creator_id
      ) values ('found', 'Found wallet', 'At the station', 40.7, -74, '${userId}')
      returning id
    `)
    const reportId = inserted.rows[0].id

    await database.exec(`select set_config('request.jwt.claim.sub', '${otherUserId}', false)`)
    await database.exec(`select set_config('request.jwt.claims', '{"email":"other@example.com"}', false)`)
    await database.query(`
      insert into storage.objects (bucket_id, name)
      values ('report-photos', '${otherUserId}/wallet.png')
    `)
    await database.exec(`select set_config('request.jwt.claim.sub', '${userId}', false)`)
    await database.exec(`select set_config('request.jwt.claims', '{"email":"user@example.com"}', false)`)

    const deniedReportDelete = await database.query(
      `delete from public.reports where id = '${reportId}' returning id`,
    )
    assert.equal(deniedReportDelete.rows.length, 0)

    const deniedPhotoDelete = await database.query(`
        delete from storage.objects
        where bucket_id = 'report-photos' and name = '${otherUserId}/wallet.png'
        returning id
      `)
    assert.equal(deniedPhotoDelete.rows.length, 0)

    await database.exec(`select set_config('request.jwt.claim.sub', '${adminUserId}', false)`)
    await database.exec(`select set_config('request.jwt.claims', '{"email":"salomongonzalo8@gmail.com"}', false)`)

    const deletedReport = await database.query(`
      delete from public.reports
      where id = '${reportId}'
      returning id
    `)
    assert.equal(deletedReport.rows.length, 1)

    const deletedPhoto = await database.query(`
      delete from storage.objects
      where bucket_id = 'report-photos' and name = '${otherUserId}/wallet.png'
      returning id
    `)
    assert.equal(deletedPhoto.rows.length, 1)

    const isAdmin = await database.query(`
      select public.is_report_admin() as is_admin
    `)
    assert.equal(isAdmin.rows[0].is_admin, true)
  } finally {
    await database.close()
  }
})
