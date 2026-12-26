# Non-functional requirements

## Measured targets

Measured on 25/12/2026 on one local machine with 8 products. Source: performance report in the QA repository.

| ID | Requirement | Target | Measured | Result |
|---|---|---|---|---|
| NFR-01 | The product list API is fast with 10 virtual users | p95 below 500 ms | 14.5 to 15.6 ms | Met |
| NFR-02 | The product list API is stable under the same load | Below 1% failed requests | 0 of 1,800 | Met |
| NFR-03 | The main content appears quickly on mobile (LCP) | At most 2.5 s | 47.3 s home, 11.8 s list, 11.5 s detail | Not met, LQ-104 |
| NFR-04 | The layout does not jump while loading (CLS) | At most 0.1 | 0 on 3 pages | Met |
| NFR-05 | The page is not blocked while loading (TBT) | At most 200 ms | 23 to 35 ms | Met |
| NFR-06 | Pages are accessible (Lighthouse score) | At least 90 | 91 home, 86 list, 83 detail | Not met, LQ-105, LQ-106 |
| NFR-07 | A product can be added to the cart with the keyboard only | Possible | Possible | Met |

## Built into the code, checked by reading

| ID | Requirement | How |
|---|---|---|
| NFR-08 | Passwords are not readable in the database | bcrypt hash |
| NFR-09 | Scripts on the page cannot read the refresh token | HTTP-only cookie |
| NFR-10 | Reset and verification tokens are not readable in the database | Only a hash is saved |
| NFR-11 | Guessing passwords and flooding emails is limited | Rate limits on sign-in and on emails. The numbers differ from the decision, and registration has no limit ([BR-07](business-rules.md#accounts)) |
| NFR-12 | Every admin API checks the role on the server | Middleware on the route |
| NFR-13 | An order is saved completely or not at all | Database transaction |
| NFR-14 | Stock cannot become negative | Check constraint in the database |
| NFR-15 | The user interface is in Vietnamese | Exceptions: LQ-32, LQ-77 |

## Not measured

Behaviour under heavy load, availability, backup and recovery, and support for different browsers. There are no targets for these because the app runs only as a local demo.
