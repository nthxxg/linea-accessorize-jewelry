# API documentation

The reference for the API is **Swagger**. It runs with the backend.

| What | Where |
|---|---|
| Swagger UI, to read and try every endpoint | <http://localhost:3001/api-docs> |
| OpenAPI file, to import into Postman | <http://localhost:3001/api/openapi.json> |
| List of all endpoints on one page | [ENDPOINT-INDEX.md](ENDPOINT-INDEX.md) |
| Error responses and codes | [ERROR-CODES.md](ERROR-CODES.md) |

Start the backend first: see [Run it locally](../../README.md#run-it-locally).

## Get an access token

1. In Swagger UI, open **Auth**, then `POST /auth/signin`, and press **Try it out**.
2. Send a demo account from the seed data (local use only):

   ```json
   { "username": "customer1", "password": "customer123" }
   ```

3. Copy `data.accessToken` from the response.
4. Press **Authorize** at the top of the page and paste the token, without the word "Bearer".

The token is valid for 15 minutes. For staff and admin endpoints, sign in with a staff or admin account.

## Use Postman

1. In Postman, choose **Import** and paste `http://localhost:3001/api/openapi.json`.
2. Set the authorization of the collection to **Bearer Token** and paste the token.

Ready-made collections with automatic checks (sign-in, cart, checkout, vouchers) are in the QA repository: [linea-qa-portfolio, folder `api/`](https://github.com/nthxxg/linea-qa-portfolio/tree/main/api).

## Keep it up to date

Run these in `backend/` after changing a route:

| Command | What it does |
|---|---|
| `npm run docs:check` | Compares the Express routes with Swagger: same endpoints, same access level. Fails on any difference |
| `npm run docs:index` | Writes ENDPOINT-INDEX.md again from Swagger |
