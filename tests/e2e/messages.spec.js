// @ts-check
import { test, expect } from '../../src/fixtures.js';
import { buildMessage } from '../../src/data/messages.js';
import { AdminMessagesPage } from '../../src/pages/admin-messages-page.js';

test('a message the admin opens in the inbox is marked as read in the API', async ({ adminPage, messageClient, deleteMessagesFrom }) => {
  const message = buildMessage();
  deleteMessagesFrom(message.name);
  const inApi = async () => (await messageClient.listMessages()).find((m) => m.subject === message.subject);

  await test.step('a guest sends a message through the API: unread', async () => {
    expect((await messageClient.create(message)).status()).toBe(201);
    expect(await inApi()).toMatchObject({ name: message.name, read: false });
  });

  await test.step('admin opens it in the inbox', async () => {
    const inbox = new AdminMessagesPage(adminPage);
    await inbox.open();
    await inbox.openMessage(message.name);
    await expect(inbox.messageDialog).toContainText(message.description);
  });

  await test.step('the API now reports it as read', async () => {
    await expect.poll(async () => (await inApi())?.read).toBe(true);
  });
});
