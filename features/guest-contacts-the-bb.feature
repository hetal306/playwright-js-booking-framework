@guest
Feature: Guest contacts the B&B
  As a guest with a question
  I want to send a message through the website
  So that the B&B can answer me without a phone call

  @smoke
  Scenario: Guest sends a question and the admin reads it
    When the guest sends a message through the contact form
    Then the guest is thanked by name
    When the admin opens the guest's message in the inbox
    Then the admin sees the guest's name, email, phone, subject and message

  Scenario Outline: Guest is told what is wrong with the <field>
    When the guest sends a message with the <field> "<value>"
    Then the guest is told "<message>"
    And the B&B receives no message from the guest

    Examples:
      | field   | value               | message                                         |
      | name    |                     | Name may not be blank                           |
      | email   | not-an-email        | must be a well-formed email address             |
      | phone   | 0123456789          | Phone must be between 11 and 21 characters.     |
      | subject | Hi!                 | Subject must be between 5 and 100 characters.   |
      | message | Only nineteen chars | Message must be between 20 and 2000 characters. |
