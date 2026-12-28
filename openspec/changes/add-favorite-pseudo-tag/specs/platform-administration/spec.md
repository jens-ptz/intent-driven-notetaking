# platform-administration Specification (Delta)

## ADDED Requirements

### Requirement: Browse All Favorites - An Administrator inspects favorites across all Accounts

An **Administrator** SHALL retrieve every live favorite across all live **Accounts** and live **Notes**
(including each **Note**'s title, **Owner**, **Publication State**, favoriting user name, and timestamp),
optionally filtered by favoriting user name. Favorites belonging to soft-deleted **Accounts** or
soft-deleted **Notes** MUST be excluded. Regular **Registered Users** and anonymous visitors MUST be
refused.

#### Scenario: An administrator lists favorites across every account and filters by user

```gherkin
Given Priya owns a private note titled "Priya draft"
And Marek owns a published note titled "Marek guide"
And Priya marked "Marek guide" as a favorite
And Marek marked "Marek guide" as a favorite
When Hans lists all favorites as an administrator
Then the admin favorites list includes "Marek guide" favorited by Priya
And the admin favorites list includes "Marek guide" favorited by Marek
When Hans lists all favorites filtered by "priya" as an administrator
Then the admin favorites list includes "Marek guide" favorited by Priya
And the admin favorites list does not include favorites by Marek
```

#### Scenario: Regular users and visitors are refused the admin favorites list

```gherkin
Given Priya is signed in and holds the user role only
When Priya tries to list all favorites as an administrator
Then the attempt is refused as forbidden
When an unauthenticated visitor tries to list all favorites as an administrator
Then the attempt is refused as unauthenticated
```
