# note-publication

## ADDED Requirements

### Requirement: Guard Location - A Note using a picture that carries a location is not published

A **Publication Request** for a **Note** embedding one of its **Owner**'s pictures marked as carrying a
location MUST be refused, and the refusal SHALL name those pictures. Saving a pending or published **Note**
so that it embeds such a picture MUST be refused in the same way. A private **Note** SHALL embed such
pictures without restriction.

#### Scenario: Publication is refused for a note with a picture carrying a location

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
And Priya owns a private note titled "Garden" embedding her asset "geotagged.jpg"
When Priya tries to request publication of that note
Then the request is refused because "geotagged.jpg" carries a location
And the note is still private
```

#### Scenario: Publication succeeds once the picture is replaced

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
And Priya uploads the sample file "portrait.jpg"
And Priya owns a private note titled "Garden" embedding her asset "geotagged.jpg"
When Priya changes the text of "Garden" to embed her asset "portrait.jpg"
And Priya requests publication of that note
Then the note is pending publication
```

#### Scenario: A published note cannot be saved with a picture carrying a location

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
And Priya owns a published note titled "Garden"
When Priya tries to change the text of "Garden" to embed her asset "geotagged.jpg"
Then the change is refused because "geotagged.jpg" carries a location
And "Garden" is still on the public feed
```

#### Scenario: A private note may use a picture carrying a location

```gherkin
Given Priya holds an account
And Priya uploads the sample file "geotagged.jpg"
When Priya creates a note titled "Garden" embedding her asset "geotagged.jpg"
Then Priya owns a note titled "Garden"
```
