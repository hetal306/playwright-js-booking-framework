// @ts-check
import { When, Then } from './fixtures.js';
import { expect } from '../../src/fixtures.js';
import { buildMessage } from '../../src/data/messages.js';

/** @typedef {import('../../src/data/messages.js').ContactMessage} ContactMessage */

/**
 * Field names as a feature file says them; the form's "Message" is `description` in the API.
 * @type {Record<string, keyof ContactMessage>}
 */
const FORM_FIELDS = { name: 'name', email: 'email', phone: 'phone', subject: 'subject', message: 'description' };

When('the guest sends a message through the contact form', async ({ contactForm, deleteMessagesFrom, story }) => {
  story.message = buildMessage();
  deleteMessagesFrom(story.message.name);
  await contactForm.open();
  await contactForm.send(story.message);
});

When('the guest sends a message with the {word} {string}', async ({ contactForm, deleteMessagesFrom, story }, field, value) => {
  const key = FORM_FIELDS[field];
  if (!key) throw new Error(`Unknown form field "${field}", use one of ${Object.keys(FORM_FIELDS).join(', ')}`);
  story.message = buildMessage({ [key]: value });
  // Should the message be accepted after all, it is still removed.
  deleteMessagesFrom(story.message.name);
  await contactForm.open();
  await contactForm.send(story.message);
});

When("the admin opens the guest's message in the inbox", async ({ logInAsAdmin, adminMessagesPage, story }) => {
  await logInAsAdmin();
  await adminMessagesPage.open();
  await adminMessagesPage.openMessage(story.message.name);
});

Then('the guest is thanked by name', async ({ contactForm, story }) => {
  await expect(contactForm.thanks(story.message)).toBeVisible();
});

Then('the guest is told {string}', async ({ contactForm }, message) => {
  await expect(contactForm.errorMessages).toContainText(message);
});

Then("the admin sees the guest's name, email, phone, subject and message", async ({ adminMessagesPage, story }) => {
  const { name, email, phone, subject, description } = story.message;
  for (const text of [name, email, phone, subject, description]) {
    await expect(adminMessagesPage.messageDialog).toContainText(text);
  }
});

Then('the B&B receives no message from the guest', async ({ request, story }) => {
  const { messages } = await (await request.get('/api/message')).json();
  expect(messages).not.toContainEqual(expect.objectContaining({ subject: story.message.subject }));
});
