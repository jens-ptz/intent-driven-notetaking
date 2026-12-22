# web-client

## ADDED Requirements

### Requirement: Manage Note Templates - An Administrator manages Note Templates from the note types screen

The note types administration screen SHALL show, for each **Note Type**, its **Note Templates**, and let an
**Administrator** add, edit and delete them and set the position that orders them, including on rows locked
by usage and on the default `standard` type. The screen SHALL show how many templates each **Note Type** has.

#### Scenario: An administrator adds, edits and deletes a template in the browser

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans opens the templates of the note type "Person"
And Hans adds the template "Biography" with the body "## AuthorName"
Then the note type "Person" lists the template "Biography"
And the note type "Person" shows 1 template in the administration list
When Hans edits the template "Biography" to "Life" with the body "## Life of AuthorName"
Then the note type "Person" lists the template "Life"
When Hans deletes the template "Life"
Then the note type "Person" lists no templates
```

#### Scenario: Templates can be managed on a note type shown as locked

```gherkin
Given Priya owns a note titled "Meditations" with note type "Quote"
And Hans is signed in as an administrator
When Hans opens the note types administration screen
Then "Quote" is shown as locked in the note types administration list
When Hans opens the templates of the note type "Quote"
And Hans adds the template "Attributed quote" with the body "> First point"
Then the note type "Quote" lists the template "Attributed quote"
```

#### Scenario: An administrator sets the position that orders a note type's templates

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans opens the templates of the note type "Person"
And Hans adds the template "Short profile" with the body "AuthorName in brief" at position 2
And Hans adds the template "Biography" with the body "## AuthorName" at position 1
Then the note type "Person" lists the templates "Biography" and "Short profile" in that order
When Hans moves the template "Short profile" to position 0
Then the note type "Person" lists the templates "Short profile" and "Biography" in that order
```

#### Scenario: A template added without a position goes to the end

```gherkin
Given Hans is signed in as an administrator
When Hans opens the note types administration screen
And Hans opens the templates of the note type "Person"
And Hans adds the template "Short profile" with the body "AuthorName in brief"
And Hans adds the template "Biography" with the body "## AuthorName"
Then the note type "Person" lists the templates "Short profile" and "Biography" in that order
```

### Requirement: Apply Note Template - A Registered User starts a Note from a Note Template

The new-note editor SHALL offer the chosen **Note Type**'s **Note Templates** in a dropdown defaulting to
"No template", shown only when that type has templates. Picking one SHALL write it into the body, placing
existing body text at its `{{content}}` marker or, without a marker, after it. Title and abstract MUST stay
untouched.

#### Scenario: Picking a template fills an empty note body

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName\n\n- First point"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
Then the template picker offers "No template" and "Biography"
And the editor body is empty
When Priya picks the template "Biography"
Then the editor body is "## AuthorName\n\n- First point"
```

#### Scenario: No template picker is shown for a note type without templates

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
Then no template picker is shown
When Priya chooses the note type "Person" in the editor
Then the template picker offers "No template" and "Biography"
```

#### Scenario: Existing text is placed at the template's content marker

```gherkin
Given the note type "Person" has the template "Framed" with body "## AuthorName\n\n{{content}}\n\n## Sources"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya types "Born in Cordoba." into the editor
And Priya picks the template "Framed"
Then the editor body is "## AuthorName\n\nBorn in Cordoba.\n\n## Sources"
```

#### Scenario: Existing text is appended when the template has no content marker

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya types "Born in Cordoba." into the editor
And Priya picks the template "Biography"
Then the editor body is "## AuthorName\n\nBorn in Cordoba."
```

#### Scenario: The content marker disappears when there is no existing text

```gherkin
Given the note type "Person" has the template "Framed" with body "## AuthorName\n\n{{content}}\n\n## Sources"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya picks the template "Framed"
Then the editor body is "## AuthorName\n\n\n\n## Sources"
```

#### Scenario: Switching templates starts again from the author's own text

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
And the note type "Person" has the template "Short profile" with body "AuthorName in brief"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya types "Born in Cordoba." into the editor
And Priya picks the template "Biography"
And Priya picks the template "Short profile"
Then the editor body is "AuthorName in brief\n\nBorn in Cordoba."
When Priya picks the template "No template"
Then the editor body is "Born in Cordoba."
```

#### Scenario: Text edited after applying a template counts as the author's own

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
And the note type "Person" has the template "Short profile" with body "AuthorName in brief"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya picks the template "Biography"
And Priya types "## Seneca" into the editor
And Priya picks the template "Short profile"
Then the editor body is "AuthorName in brief\n\n## Seneca"
```

#### Scenario: Changing the note type resets the template choice

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
And the note type "Quote" has the template "Attributed quote" with body "> First point"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya picks the template "Biography"
And Priya chooses the note type "Quote" in the editor
Then the template picker offers "No template" and "Attributed quote"
And the editor body is empty
```

#### Scenario: A note saved from a template keeps the template text

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya titles the note "Seneca"
And Priya picks the template "Biography"
And Priya saves the note
Then reading the note "Seneca" shows the text "## AuthorName"
```

#### Scenario: A template leaves the title and abstract untouched

```gherkin
Given the note type "Person" has the template "Biography" with body "## AuthorName"
When Priya opens the new note editor
And Priya chooses the note type "Person" in the editor
And Priya titles the note "Seneca"
And Priya picks the template "Biography"
Then the editor title is "Seneca"
```
