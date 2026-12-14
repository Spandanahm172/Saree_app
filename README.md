# Saree_app
personal project

# AARA saree app

```
App / website ──> Python API ──> MongoDB (sarees)
                      │
                      └──> Kafka ──> sink ──> S3 ──> Athena ──> Tableau
```

The app is Expo / React Native (Android, iPhone, web). The backend is in `backend/`.

## Run it on your computer

You need Node 22.13 or newer (`winget install OpenJS.NodeJS.LTS`) and Docker Desktop, running.

1. Copy `.env.example` to `.env` and fill in the three secrets.
2. Start the backend and add the sample sarees:

       docker compose up -d --build
       docker compose exec api python -m app.jobs seed

3. Start the app:

       npm install
       npm run web

With `EXPO_PUBLIC_API_URL` empty, the app shows built-in sample sarees and needs no backend.
A real phone can't reach `localhost`; test phones against the hosted HTTPS address.

## Change a saree photo

Put a new `https://` link in the product's `image_url`, using the admin call (PowerShell):

    Invoke-RestMethod -Method Patch http://localhost:8000/admin/products/SAR001 -Headers @{'X-Admin-Key'='YOUR_ADMIN_KEY'} -ContentType 'application/json' -Body '{"image_url":"https://example.com/photo.jpg"}'

The same call changes `price`, `stock` and `is_active`. Then refresh the app.

## Activity and snapshots

- Views, wishlist saves and bag adds go to the Kafka topic `shop-events`. They hold no personal data.
- If Kafka is down, the shop keeps working and the API holds activity for about two minutes.
  Activity from longer outages is lost.
- Saved files can appear a few minutes late after a restart.
- The sink saves them every minute to `local-s3/events/`, or to S3 when `S3_BUCKET` is set.
- Copy the whole catalogue to `snapshots/`:

      docker compose exec sink python -m app.jobs snapshot

## Test orders

Checkout saves an order in MongoDB and reserves stock. **No payment is taken.** Use made-up names and addresses.
Kafka receives only the product and quantity, never the customer's details. To list the latest orders:

    Invoke-RestMethod http://localhost:8000/admin/orders -Headers @{'X-Admin-Key'='YOUR_ADMIN_KEY'}

## Host it (testing)

The simplest setup is one AWS server running the same Docker Compose file, plus one S3 bucket.

1. In AWS, set a monthly **budget alert** and turn on two-factor login first.
2. Create a private S3 bucket (keep **Block all public access** on).
3. Launch an Ubuntu server in Mumbai with at least 4 GB of memory and install Docker.
   Open ports 80 and 443 only; allow SSH from your own address only (or use Session Manager).
4. Give the server an IAM role that may only `s3:PutObject` on that bucket. No access keys in files.
   On EC2, set the instance metadata response hop limit to 2 so containers can use the role.
5. Point a domain name (for example `api.yourshop.com`) at the server.
6. Copy the project to the server, create `.env` with **new** secrets, `S3_BUCKET`, `API_DOMAIN`
   and `CORS_ORIGINS` (your website's address), then:

       docker compose --profile hosted up -d --build
       docker compose exec api python -m app.jobs seed

7. Set `EXPO_PUBLIC_API_URL=https://api.yourshop.com` and rebuild the app.
   For the website: `npx expo export --platform web`, then host the `dist` folder.

## Tableau

1. In Athena, create tables over the bucket (replace `YOUR_BUCKET`):

```sql
CREATE EXTERNAL TABLE shop_events (event_id string, occurred_at string, type string, product_id string, quantity int)
PARTITIONED BY (dt string)
ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe'
LOCATION 's3://YOUR_BUCKET/events/';

CREATE EXTERNAL TABLE product_snapshot (id string, name string, price int, stock int, fabric string, colour string)
PARTITIONED BY (dt string)
ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe'
LOCATION 's3://YOUR_BUCKET/snapshots/product/';

MSCK REPAIR TABLE shop_events;
MSCK REPAIR TABLE product_snapshot;
```

Run the two `MSCK REPAIR` lines again to pick up new days.

2. In Tableau Desktop, connect to **Amazon Athena** and join the two tables on `product_id = id` and the same `dt`
   (take a snapshot daily). Delivery is at least once, so count distinct `event_id`.
3. **Tableau Public** can't connect to Athena and publishes everything openly. For testing with made-up data,
   download an Athena result as CSV and open that.

## Public now, private later

A public GitHub repo and test dashboards with made-up data are fine. These stay locked from the first day:
`.env`, MongoDB, Kafka, the S3 bucket and the admin key.

Before real customers: make the repo and dashboards private, create new secrets, add backups for MongoDB
(or move to MongoDB Atlas), monitoring, a privacy notice, order confirmation, and customer login and payments (not built yet).
Anyone can place a test order and reserve stock, so add payment or phone verification before launch.
One server with one Kafka broker is for testing: if it fails, the shop is down and unsaved events can be lost.

## Tests

    npm test
    cd backend
    python -m venv .venv
    .venv\Scripts\pip install -r requirements-dev.txt
    .venv\Scripts\python -m pytest

## Sample photos and data

Photos are from Wikimedia Commons (`data/image-sources.md`). Names, prices and stock are made up.
Replace them before selling.
