@admin
Feature: Admin manages rooms
  As the owner of Shady Meadows B&B
  I want to add, change and remove rooms in the admin area
  So that guests can book every room I offer, at the right price

  @smoke
  Scenario: Admin logs in and out with the demo account
    Given the admin is on the login page
    When the admin logs in with the demo account
    Then the admin sees the list of rooms
    When the admin logs out
    Then the admin is back on the B&B's home page
    And the admin pages ask for a login again

  Scenario: Admin cannot log in with a wrong password
    Given the admin is on the login page
    When the admin logs in with a wrong password
    Then the admin is told that the credentials are invalid

  Scenario Outline: Admin adds a <type> room for £<price> per night
    Given the admin is logged in
    When the admin adds a <type> room for £<price> per night with "<features>"
    Then the room list shows the new room as <type> for <price> with "<features>"
    And guests see the room for £<price> per night

    @smoke
    Examples: The most common room
      | type   | price | features |
      | Double | 120   | WiFi, TV |

    Examples: Other room types and the price limits
      | type   | price | features          |
      | Single | 1     | Radio             |
      | Suite  | 999   | TV, Safe, Views   |

  Scenario Outline: Admin is told "<message>" for a new room
    Given the admin is logged in
    When the admin adds a room named "<name>" for £<price> per night
    Then the admin is told "<message>"

    Examples:
      | name           | price | message                            |
      |                | 100   | Room name must be set              |
      | QA-PRICE-ZERO  | 0     | must be greater than or equal to 1 |
      | QA-PRICE-1000  | 1000  | must be less than or equal to 999  |

  Scenario: Admin changes the price of a room
    Given the B&B has a Double room for £120 per night
    And the admin is logged in
    When the admin changes the price of the room to £135
    Then the room details show a price of 135
    And guests see the room for £135 per night

  Scenario: Admin removes a room
    Given the B&B has a Single room for £90 per night
    And the admin is logged in
    When the admin removes the room
    Then the room is no longer in the room list
    And the room is no longer offered to guests
