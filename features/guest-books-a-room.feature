@guest
Feature: Guest books a room
  As a guest of Shady Meadows B&B
  I want to book a room on the website
  So that my stay is reserved without having to call the B&B

  Background:
    Given the B&B has a Double room for £120 per night

  @smoke
  Scenario: Guest books a free room for three nights
    When the guest opens the room for a stay of 3 nights
    Then the price summary shows
      | Item            | Amount |
      | £120 x 3 nights | £360   |
      | Cleaning fee    | £25    |
      | Service fee     | £15    |
      | Total           | £400   |
    When the guest reserves the room with their contact details
    Then the booking is confirmed for the chosen dates
    And the B&B has the booking under the guest's name

  Scenario: Guest sends the booking form without their details
    When the guest opens the room for a stay of 2 nights
    And the guest reserves the room without filling in the form
    Then the guest is asked for their first and last name
    And the B&B has no booking for the room

  # Known issue (Dec 2026): the booking service rightly answers 409 Conflict, but the website
  # expects a list of error messages in the answer and the whole page crashes instead.
  @fail
  Scenario: Guest picks dates that are already booked
    Given the room is already booked for a stay of 2 nights
    When the guest opens the room for the same dates
    And the guest reserves the room with their contact details
    Then the guest is told that the room is not available for these dates

  # Known issue (Dec 2026): the home page shows only the first three rooms of the B&B and there
  # is no other list of rooms, so guests never see a room the B&B adds later.
  @fail
  Scenario: A new room is offered on the home page
    When the guest picks a stay of 3 nights on the home page
    Then the room is offered for these dates
