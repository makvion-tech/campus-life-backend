// Run with: node --test tests
// The database is replaced by a small in-memory stand-in, so this checks the rules only.
const test = require('node:test');
const assert = require('node:assert/strict');

const GROUP = 'a1111111-1111-4111-8111-111111111111';
const MEMBER = { id: 'b2222222-2222-4222-8222-222222222222' };
const OTHER_MEMBER = { id: 'c3333333-3333-4333-8333-333333333333' };
const CREATOR = { id: 'd4444444-4444-4444-8444-444444444444' };
const STRANGER = { id: 'e5555555-5555-4555-8555-555555555555' };

const messages = [];
const resources = [];
let nextId = 1;
const memberships = {
  [MEMBER.id]: { membership_status: 'active' },
  [OTHER_MEMBER.id]: { membership_status: 'active' },
  'pending-user': { membership_status: 'pending' },
};
const fakePrisma = {
  study_groups: { findUnique: async ({ where }) => (where.id === GROUP ? { id: GROUP, status: 'active', creator_id: CREATOR.id } : null) },
  study_group_members: { findUnique: async ({ where }) => memberships[where.group_id_student_id.student_id] || null },
  profiles: { findMany: async ({ where }) => where.id.in.map((id) => ({ id, full_name: 'Person ' + id.slice(0, 2), avatar_path: null })) },
  group_messages: {
    findMany: async () => [...messages].reverse(),
    count: async () => messages.length,
    create: async ({ data }) => { const row = { id: 'm' + nextId++, created_at: new Date(), ...data }; messages.push(row); return row; },
    findUnique: async ({ where }) => messages.find((m) => m.id === where.id) || null,
    delete: async ({ where }) => { messages.splice(messages.findIndex((m) => m.id === where.id), 1); },
  },
  group_resources: {
    findMany: async () => [...resources].reverse(),
    count: async () => resources.length,
    create: async ({ data }) => { const row = { id: 'r' + nextId++, created_at: new Date(), ...data }; resources.push(row); return row; },
    findUnique: async ({ where }) => resources.find((r) => r.id === where.id) || null,
    delete: async ({ where }) => { resources.splice(resources.findIndex((r) => r.id === where.id), 1); },
  },
  $transaction: async (calls) => Promise.all(calls),
};
const dbPath = require.resolve('../src/config/database');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakePrisma };
const service = require('../src/modules/groupSpace/groupSpace.service');

const status = async (fn) => { try { await fn(); return 200; } catch (e) { return e.statusCode || e.status || 500; } };

test('a stranger gets 403 on every route', async () => {
  assert.equal(await status(() => service.listMessages(STRANGER, 'study_group', GROUP, {})), 403);
  assert.equal(await status(() => service.sendMessage(STRANGER, 'study_group', GROUP, { content: 'hi' })), 403);
  assert.equal(await status(() => service.deleteMessage(STRANGER, 'study_group', GROUP, 'm1')), 403);
  assert.equal(await status(() => service.listResources(STRANGER, 'study_group', GROUP, {})), 403);
  assert.equal(await status(() => service.addResource(STRANGER, 'study_group', GROUP, { title: 'Notes', url: 'https://example.org' })), 403);
  assert.equal(await status(() => service.deleteResource(STRANGER, 'study_group', GROUP, 'r1')), 403);
});
test('someone whose request is still pending cannot read or write', async () => {
  assert.equal(await status(() => service.listMessages({ id: 'pending-user' }, 'study_group', GROUP, {})), 403);
  assert.equal(await status(() => service.sendMessage({ id: 'pending-user' }, 'study_group', GROUP, { content: 'hi' })), 403);
});
test('a group that does not exist is 404, not 403', async () => {
  assert.equal(await status(() => service.listMessages(MEMBER, 'study_group', 'f6666666-6666-4666-8666-666666666666', {})), 404);
});
test('an active member can chat, and the sender comes from the signed-in user', async () => {
  const sent = await service.sendMessage(MEMBER, 'study_group', GROUP, { content: 'Hello group', sender_id: STRANGER.id });
  assert.equal(sent.sender_id, MEMBER.id);
  const { items, meta } = await service.listMessages(OTHER_MEMBER, 'study_group', GROUP, {});
  assert.equal(items.length, 1);
  assert.equal(items[0].content, 'Hello group');
  assert.ok(items[0].sender, 'the sender is named');
  assert.equal(meta.total, 1);
});
test('a member cannot delete someone else message, the sender and the group creator can', async () => {
  const { id } = messages[0];
  assert.equal(await status(() => service.deleteMessage(OTHER_MEMBER, 'study_group', GROUP, id)), 403);
  assert.equal(await status(() => service.deleteMessage(CREATOR, 'study_group', GROUP, id)), 200);
  const again = await service.sendMessage(MEMBER, 'study_group', GROUP, { content: 'Again' });
  assert.equal(await status(() => service.deleteMessage(MEMBER, 'study_group', GROUP, again.id)), 200);
});
test('only a group manager can add a WhatsApp invite, a member can add other links', async () => {
  const invite = { title: 'WhatsApp group', url: 'https://chat.whatsapp.com/AbCdEf12345' };
  assert.equal(await status(() => service.addResource(MEMBER, 'study_group', GROUP, invite)), 403);
  assert.equal(await status(() => service.addResource(CREATOR, 'study_group', GROUP, invite)), 200);
  assert.equal(await status(() => service.addResource(MEMBER, 'study_group', GROUP, { title: 'Notes', url: 'https://example.org/notes' })), 200);
});
test('a WhatsApp link cannot slip past by port, scheme, case or another WhatsApp host', async () => {
  for (const url of ['http://chat.whatsapp.com/AbC', 'https://chat.whatsapp.com:443/AbC', 'https://CHAT.WhatsApp.com./AbC', 'https://api.whatsapp.com/send?phone=1', 'https://www.whatsapp.com/x', 'https://wa.me/123']) {
    assert.equal(await status(() => service.addResource(MEMBER, 'study_group', GROUP, { title: 'x', url })), 403, url);
  }
  // look-alike hosts are not WhatsApp, so they are ordinary links
  assert.equal(await status(() => service.addResource(MEMBER, 'study_group', GROUP, { title: 'x', url: 'https://chat.whatsapp.com.example.org/a' })), 200);
});
let zodInstalled = true;
try { require.resolve('zod'); } catch { zodInstalled = false; }
test('a link with a username or password inside it is refused by validation', { skip: !zodInstalled && 'zod is not installed in this checkout' }, () => {
  const { resourceSchema } = require('../src/modules/groupSpace/groupSpace.validation');
  assert.equal(resourceSchema.safeParse({ title: 'Notes', url: 'https://chat.whatsapp.com@example.org/a' }).success, false);
  assert.equal(resourceSchema.safeParse({ title: 'Notes', url: 'https://example.org/a' }).success, true);
});
test('links are added by members and removed by the person who added them or the creator', async () => {
  const r = await service.addResource(MEMBER, 'study_group', GROUP, { title: 'Past questions', url: 'https://example.org/q' });
  assert.equal(r.added_by, MEMBER.id);
  assert.equal(await status(() => service.deleteResource(OTHER_MEMBER, 'study_group', GROUP, r.id)), 403);
  assert.equal(await status(() => service.deleteResource(CREATOR, 'study_group', GROUP, r.id)), 200);
});
