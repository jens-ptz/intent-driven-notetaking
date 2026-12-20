# user-accounts

## MODIFIED Requirements

### Requirement: Delete Own Account - Self-deletion cascades to the holder's Notes

A signed-in **Registered User** SHALL delete their own **Account**. Deleting an **Account** MUST apply a
**Soft Delete** to every **Note** that **Account** owns (leaving the **Public Feed** immediately), and MUST
remove the user's non-owner access rows without deleting **Notes** owned by other **Registered Users**. The
deleted holder MUST NOT be able to sign in afterwards.

#### Scenario: A user deletes their own account

```gherkin
Given Priya is signed in
When Priya deletes her account
Then she can no longer sign in with her former credentials
```

#### Scenario: Deleting an account removes its published notes from the Public Feed

```gherkin
Given Priya owns a published note titled "Rust notes"
When Priya deletes her account
Then "Rust notes" is absent from the public feed
```

#### Scenario: Deleting a collaborator's account does not delete notes owned by someone else

```gherkin
Given Priya owns a published note titled "Stoic Ethics"
And Marek holds an account
And Priya grants Marek collaborator access to "Stoic Ethics"
When Marek deletes his account
Then "Stoic Ethics" is listed on the public feed
And listing access for "Stoic Ethics" as Priya does not include Marek
```
