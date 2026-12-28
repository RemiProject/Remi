# Remi | Live narration

Start with frame one. Times are minutes and seconds. Pause briefly between cues. Let the last line settle over the wordmark.

**00:00–00:08**

How does Remi recognize the same food under different names on a receipt and in your kitchen?

**00:08–00:15**

We enter three lines in the app. Full cream milk, a bag and the total.

**00:15–00:23**

The bag counts toward the total. The app keeps the pack size and price. Only the food name goes to matching.

**00:23–00:31**

The request reaches GraphQL. The server verifies the token and checks for an active session.

**00:31–00:39**

Once membership is confirmed, the resolver passes the household ID, user ID and names to the service.

**00:39–00:47**

The service accepts up to eighty names. It reads the catalogue and stock together in one read-only snapshot.

**00:47–00:55**

The printed name is an alias. Follow its food ID to the entry for whole milk.

**00:55–01:03**

That ID also connects inventory. Remi compares food names, aliases and product labels.

**01:03–01:12**

PostgreSQL compares overlapping groups of three characters. This receipt name gives us sixteen groups.

**01:12–01:21**

Word similarity ranks up to four foods. Full-text similarity breaks ties. Whole milk clears both confidence thresholds.

**01:21–01:28**

Our two amounts total five hundred millilitres. The other nine hundred belong to another household.

**01:28–01:36**

The reply includes stock and suggested storage. The app restores the pack size.

**01:36–01:45**

We bought one litre and already had half a litre. We can edit the suggestion before confirming.

**01:45–01:54**

One matching query brings the app, server and database together to answer a simple question.

**01:54–02:00**

Is this the right food? You decide what to add.
