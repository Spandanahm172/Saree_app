# Saree_app
personal project

# PS saree app

PS is a saree shop: a website and phone app (JavaScript, Expo / React Native), a Python API, MongoDB and Kafka.
Spark is not used.

## What connects to what

```
Website / app ──> API ──> MongoDB            (sarees, stock, orders)
                   │
                   └──> Kafka ──> sink ──> local-s3 folder, or S3     (views, bag adds, orders)
                                                  ┆
                                                  └┄┄> Athena ──> Tableau   (planned, not built)
```

Docker Compose runs MongoDB, Kafka, the API and the sink. MongoDB Compass can read the database from this computer.

## What each file does

**Screens** (`src/app/`)

| File | What it does | Connects to |
|---|---|---|
| `src/app/_layout.js` | Frame around every page, website header | `products.js`, `store.js`, `site.js` |
| `src/app/(tabs)/_layout.js` | Phone tabs (hidden on the website) | the four tab screens |
| `src/app/(tabs)/index.js` | Home: cover, new arrivals, occasions, weaves, colours | `filters.js`, `nav.js`, `ui.js` |
| `src/app/(tabs)/shop.js` | List with search, filters and sort kept in the web address | `filters.js`, `ui.js` |
| `src/app/product/[id].js` | One saree and similar ones, records a view | `api.js`, `store.js` |
| `src/app/(tabs)/wishlist.js` | Saved sarees | `store.js` |
| `src/app/(tabs)/bag.js` | Bag, quantity and total | `store.js` |
| `src/app/checkout.js` | Delivery form, test order (no payment) | `api.js` |
| `src/app/order-success.js` | Order number and total | `checkout.js` |

**Shared app code**

| File | What it does | Connects to |
|---|---|---|
| `src/components/ui.js` | Saree card, buttons, price | screens |
| `src/components/site.js` | Header, menu, section titles, footer | `nav.js`, `store.js` |
| `src/components/Icon.js`, `src/components/Icon.web.js` | Icons for phones and for the website | header, tabs, cards |
| `src/lib/api.js` | The only file that calls the server | `backend/app/main.py` |
| `src/lib/products.js` | Loads sarees; sample ones when no server is set | `api.js`, `data/products.json` |
| `src/lib/store.js` | Bag and wishlist saved on the device | `api.js` |
| `src/lib/filters.js` | Search, filter and sort rules | home, list |
| `src/lib/nav.js` | Opens the list with one choice selected | header, home |
| `src/lib/fonts.js`, `src/lib/fonts.web.js` | Fonts; the website one also adds the gold shine | `_layout.js` |
| `src/theme.js` | Colours, fonts, rupee format | all screens |

**Server** (`backend/`)

| File | What it does | Connects to |
|---|---|---|
| `backend/app/main.py` | API addresses, request limits, admin key, local photos | MongoDB, `orders.py`, `events.py` |
| `backend/app/orders.py` | Prices from the database, reserves stock, undoes on failure | MongoDB |
| `backend/app/events.py` | Sends activity; the shop still works if Kafka is down | Kafka |
| `backend/app/sink.py` | Saves activity every 60 seconds or 500 messages | Kafka, `storage.py` |
| `backend/app/storage.py` | Writes files to S3, or a local folder | S3 / `local-s3/` |
| `backend/app/jobs.py` | Adds sample sarees; copies the saree list to files | MongoDB, `storage.py` |
| `backend/mongo-init.js` | Database login limited to shop data | MongoDB |
| `backend/Dockerfile` | Builds the image for the API and sink | `docker-compose.yml` |
| `backend/requirements.txt`, `backend/requirements-dev.txt` | Python libraries, and the test ones | `backend/Dockerfile` |
| `backend/tests/test_flow.py` | Server tests | `backend/app/` |

**Setup and data**

| File | What it does |
|---|---|
| `docker-compose.yml` | Starts MongoDB, Kafka, API and sink |
| `.env.example` | Template for `.env`, which holds the secrets and is never uploaded |
| `app.json`, `package.json` | App name and JavaScript libraries |
| `data/products.json`, `data/image-sources.md` | Sample sarees and photo credits |
| `test/filters.test.mjs` | Filter tests |
| `test/readme.test.mjs` | Fails if a code file is missing from this list |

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

You can also edit a saree in MongoDB Compass (database `saree`, collection `product`).
Photos kept in the `local-images/` folder show at `http://localhost:8000/images/FILE_NAME`.
That folder stays on your computer and is not uploaded.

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
