// Theo Nguyen | Loans and cards | Run with mongosh from the repository root.
db = db.getSiblingDB("portfolio_banking_demo");
const sample = JSON.parse(require("fs").readFileSync("sample.json", "utf8"));
for (const name of ["loans", "cards"]) {
    for (const item of sample[name]) {
        for (const k of ["start_date", "issue_date", "expiry_date"]) {
            if (item[k]) item[k] = new Date(item[k]);
        }
        db.getCollection(name).updateOne({_id: item._id}, {$setOnInsert: item}, {upsert: true});
    }
}
// SIMPLE QUERIES

//1. Show loans with an amount greater than 10000 CAD.
printjson(db.loans.find(
    {amount: {$gt: 10000}},
    {_id: 1, loan_type: 1, amount: 1, status: 1}
).toArray());

//2. Show active personal loans.
printjson(db.loans.find(
    {$and: [
        {loan_type: "Personal"},
        {status: "Active"}
    ]},
    {_id: 1, customer_id: 1, loan_type: 1, amount: 1, status: 1}
).toArray());

//3. Show loans starting from March 1 to June 30, 2026.
printjson(db.loans.find(
    {start_date: {
        $gte: ISODate("2026-03-01T00:00:00Z"),
        $lt: ISODate("2026-07-01T00:00:00Z")
    }},
    {_id: 1, loan_type: 1, amount: 1, start_date: 1}
).toArray());

//4. Show active cards and their daily limits.
printjson(db.cards.find(
    {status: "Active"},
    {_id: 1, account_id: 1, status: 1, daily_limit: 1}
).toArray());

//5. Show cards that expired before October 7, 2026.
printjson(db.cards.find(
    {expiry_date: {$lt: ISODate("2026-10-07T00:00:00Z")}},
    {_id: 1, account_id: 1, expiry_date: 1, status: 1}
).toArray());

// ADVANCED QUERIES

//1. Calculate the total and average loan amount by loan type, including all statuses.
printjson(db.loans.aggregate([
    {$group: {
        _id: "$loan_type",
        total_amount: {$sum: "$amount"},
        average_amount: {$avg: "$amount"}
    }},
    {$sort: {_id: 1}}
]).toArray());

//2. Show the five largest active loans.
printjson(db.loans.aggregate([
    {$match: {status: "Active"}},
    {$sort: {amount: -1, _id: 1}},
    {$limit: 5},
    {$project: {_id: 1, loan_type: 1, amount: 1, status: 1}}
]).toArray());

//3. Estimate one year of simple interest for active loans.
// Assume unchanged principal for one year, with no repayments, fees or compounding.
printjson(db.loans.aggregate([
    {$match: {status: "Active"}},
    {$project: {
        _id: 1,
        amount: 1,
        interest_rate: 1,
        estimated_annual_interest: {
            $divide: [
                {$multiply: ["$amount", "$interest_rate"]},
                100
            ]
        }
    }}
]).toArray());

//4. Count cards by status, from the highest count to the lowest.
printjson(db.cards.aggregate([
    {$group: {
        _id: "$status",
        number_of_cards: {$sum: 1}
    }},
    {$sort: {number_of_cards: -1, _id: 1}}
]).toArray());

//5. Classify cards as Expired or Not expired as of October 7, 2026.
// Not expired refers to the date only. A card can still be blocked or inactive.
printjson(db.cards.aggregate([
    {$project: {
        _id: 1,
        account_id: 1,
        status: 1,
        expiry_date: 1,
        expiry_result: {
            $cond: [
                {$lt: ["$expiry_date", ISODate("2026-10-07T00:00:00Z")]},
                "Expired",
                "Not expired"
            ]
        }
    }}
]).toArray());