# Banking data in MongoDB and Amazon DynamoDB

How do you find a customer's loans quickly, and what changes when you need to rank loans across the entire portfolio?

I worked on **loans and cards** for a three-person banking database project in Advanced Database Design at Seneca Polytechnic. Our team modelled six entities. This repository focuses on my two collections, their DynamoDB counterparts and the queries I wrote for them.

[MongoDB queries](queries.mongodb.js) · [DynamoDB queries](queries.sh) · [Sample data](sample.json)

## What the sample shows

The teaching dataset contains 20 loans and 20 debit cards. The figures below describe this sample only.

| Question | Result |
| --- | --- |
| Which five active loans have the highest amounts? | All five are mortgages. L020 leads at CAD 600,000, followed by L008, L016, L004 and L012. |
| How many personal loans are active? | 2 |
| How many cards are active? | 12 active, 4 expired, 2 inactive and 2 blocked |
| How many cards have daily limits of at least CAD 2,000? | 8 across all statuses |

A card can be within its expiry date and still be blocked. The MongoDB pipeline reports expiry as of October 7, 2026 alongside the recorded status. The interest calculation assumes a constant principal and a simple annual rate, excluding repayments and compounding.

## Database design

| Entity | MongoDB collection | DynamoDB partition key | Sort key |
| --- | --- | --- | --- |
| Loans | `loans` | `customer_id` | `_id` |
| Cards | `cards` | `account_id` | `_id` |

MongoDB supports the portfolio-wide ranking with a filter, descending sort and limit. The five aggregation pipelines also cover loan totals and averages, estimated interest, card counts and expiry checks.

In DynamoDB, a key query retrieves loans for a known customer or cards for a known account. The other three examples scan records and apply filters. For a larger dataset, I would test an index for frequently requested filters before relying on repeated scans.

## Run locally

Run each example independently from the repository root. Both use the same sample. I adapted the original coursework for local use and added setup scripts for this portfolio.

### MongoDB

Start a local MongoDB instance and install mongosh. The script inserts missing sample IDs in the dedicated `portfolio_banking_demo` database, converts date strings to BSON dates and prints five find results followed by five aggregations.

```bash
mongosh 'mongodb://127.0.0.1:27017' --quiet --file queries.mongodb.js
```

### DynamoDB Local

Use Docker, AWS CLI v2, Bash and Python 3. In one terminal, start an empty in-memory instance.

```bash
docker run --rm -p 127.0.0.1:8000:8000 amazon/dynamodb-local -jar DynamoDBLocal.jar -inMemory -sharedDb
```

In a second terminal, run setup once per fresh instance. The scripts use a localhost endpoint and dummy credentials. Setup creates `PortfolioLoans` and `PortfolioCards`. You can run the five queries repeatedly.

```bash
bash setup.sh
bash queries.sh
```

Stopping the container clears the in-memory tables. The original group reports, customer records and teammates' notebooks are excluded.
