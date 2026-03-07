# Connect Neon PostgreSQL to DBeaver — Complete Guide

> A detailed, student-friendly guide covering the full journey: from initial setup through the SSL error to working connection. Written for backend/database learners who want to understand **why** each step matters, not just **what** to click.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Step 1: Get Your Connection Details](#step-1-get-your-connection-details)
- [Step 2: Create a PostgreSQL Connection in DBeaver](#step-2-create-a-postgresql-connection-in-dbeaver)
- [Step 3: The SSL Problem — root.crt Not Found](#step-3-the-ssl-problem--rootcrt-not-found)
- [Fix Option A: Skip Certificate Verification (Driver Properties)](#fix-option-a-skip-certificate-verification-driver-properties)
- [Fix Option B: Create the Missing root.crt File](#fix-option-b-create-the-missing-rootcrt-file)
- [Verification & ER Diagram Export](#verification--er-diagram-export)
- [Key Concepts Glossary](#key-concepts-glossary)

---

## Prerequisites

### What is Neon?

[Neon](https://neon.tech) is a **serverless PostgreSQL** hosting service. Instead of running PostgreSQL on your own machine or a VPS, Neon gives you a fully managed database in the cloud. Key points:

- **Serverless** — the database scales to zero when idle, so you only pay for what you use.
- **PostgreSQL-compatible** — it speaks the exact same protocol as a local PostgreSQL server, so any PostgreSQL client (psql, DBeaver, Prisma) can connect to it.
- **SSL required** — because your data travels over the public internet, Neon mandates encrypted connections. This is the source of the SSL issue we'll solve below.

### What is DBeaver?

[DBeaver](https://dbeaver.io) is a universal database GUI client. It can connect to PostgreSQL, MySQL, SQL Server, SQLite, and dozens of other databases through **JDBC drivers**. DBeaver is especially useful for:

- Browsing tables, running SQL queries, and inspecting data
- Generating **ER (Entity-Relationship) diagrams** — which is our goal here
- Managing multiple database connections side by side (e.g., a local SQL Server Docker container *and* a remote Neon PostgreSQL)

### What is SSL/TLS?

**SSL** (Secure Sockets Layer) and its modern successor **TLS** (Transport Layer Security) encrypt the connection between your client (DBeaver) and the server (Neon). Without SSL:

```
DBeaver  ──── plain text (password, queries, data) ────→  Neon
         anyone on the network can read this
```

With SSL:

```
DBeaver  ──── encrypted tunnel ────→  Neon
         only DBeaver and Neon can read the contents
```

Neon requires SSL because your database lives on the public internet — there's no private network protecting it.

### What You Need

| Prerequisite | Check |
|---|---|
| DBeaver installed | Community Edition is free — [dbeaver.io/download](https://dbeaver.io/download/) |
| A Neon project with data | You should have tables already (via Prisma migrate or SQL) |
| Your Neon connection string | From Neon Console or your `.env` file |
| macOS / Linux / Windows | This guide shows macOS commands; Windows equivalents noted where relevant |

---

## Step 1: Get Your Connection Details

You need five pieces of information. There are two places to find them:

### Option 1: From your Prisma `.env` file

If you've already set up Prisma, your `backend/.env` file contains a `DATABASE_URL` like:

```
DATABASE_URL="postgresql://username:password@ep-cool-name-12345.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

Parse it like this:

| Part | Value | Meaning |
|---|---|---|
| `username` | Your Neon user (before `:`) | The database role that owns your tables |
| `password` | Your Neon password (between `:` and `@`) | Authentication credential |
| `ep-cool-name-12345.ap-southeast-1.aws.neon.tech` | Host | Neon's endpoint address — `ep-` prefix is a Neon compute endpoint |
| `neondb` | Database name (after `/`, before `?`) | The logical database inside your PostgreSQL instance |
| `5432` | Port (not shown = default 5432) | Standard PostgreSQL port |

### Option 2: From the Neon Console

1. Go to [console.neon.tech](https://console.neon.tech)
2. Select your project
3. Click **Dashboard** → **Connection Details**
4. Switch the dropdown to **Parameters only** (instead of connection string)
5. Copy host, database, user, and password individually

> **Tip:** Neon passwords are generated once. If you forgot yours, go to **Roles** in the Neon sidebar and reset it. Update your `.env` file after resetting.

---

## Step 2: Create a PostgreSQL Connection in DBeaver

1. **Open DBeaver** and click the **New Database Connection** button (plug icon with a `+`, top-left toolbar) or go to **Database → New Database Connection**

2. **Select PostgreSQL** from the list → click **Next**

3. **Fill in the connection form:**

   | Field | Value | Notes |
   |---|---|---|
   | **Host** | `ep-cool-name-12345.ap-southeast-1.aws.neon.tech` | The full Neon endpoint hostname |
   | **Port** | `5432` | Default PostgreSQL port |
   | **Database** | `neondb` | Or whatever your database is named |
   | **Username** | Your Neon username | Usually `neondb_owner` or a custom name |
   | **Password** | Your Neon password | Check **Save password** so you don't re-enter it every time |

4. **Download the driver** — if this is your first PostgreSQL connection, DBeaver will prompt you to download the PostgreSQL JDBC driver. Click **Download** and wait. This driver (`postgresql-xx.x.x.jar`) is what actually speaks the PostgreSQL wire protocol.

5. **Do NOT click Test Connection yet** — we need to configure SSL first, or you'll hit an error.

### Why does DBeaver need a JDBC driver?

DBeaver is written in Java. It doesn't speak PostgreSQL natively — it delegates to a **JDBC driver** (Java Database Connectivity). The driver translates DBeaver's requests into the PostgreSQL wire protocol. When SSL is involved, the JDBC driver is responsible for the TLS handshake, certificate verification, and encryption. This is why SSL configuration happens at the driver level, not just in DBeaver's UI.

---

## Step 3: The SSL Problem — root.crt Not Found

### What happens when you click "Test Connection"

If you go to the **SSL** tab, check **Use SSL**, and click **Test Connection**, you'll likely see this error:

```
Could not open SSL root certificate file /Users/yourname/.postgresql/root.crt
```

or on some versions:

```
PKIX path building failed: unable to find valid certification path to requested target
```

### Why this error happens

Here's the chain of events:

1. **DBeaver tells the JDBC driver:** "Connect to Neon with SSL enabled"
2. **The JDBC driver begins a TLS handshake** with Neon's server
3. **Neon presents its SSL certificate** — a digital document proving "I am really `ep-xxxxx.neon.tech`"
4. **The JDBC driver tries to verify** that certificate against a **root CA certificate** stored at `~/.postgresql/root.crt`
5. **That file doesn't exist** on your machine → connection fails

### What is a root CA certificate?

Certificates form a **chain of trust**:

```
Root CA (e.g., ISRG Root X1)           ← trusted by your OS
  └── Intermediate CA (e.g., Let's Encrypt R3)
        └── Server certificate (ep-xxxxx.neon.tech)  ← presented by Neon
```

Your operating system ships with a set of **trusted root CA certificates** (in macOS, they're in the System Keychain). Web browsers use these automatically. But the PostgreSQL JDBC driver doesn't look at your OS keychain by default — it looks for a specific file at `~/.postgresql/root.crt`. Since that file doesn't exist on a fresh system, verification fails.

### Two ways to fix this

You have two options:

| | Option A: Skip verification | Option B: Provide the certificate |
|---|---|---|
| **How** | Tell the JDBC driver to skip CA verification | Export your OS's root CAs to the file the driver expects |
| **Security** | Connection is still encrypted (TLS); just no CA verification | Full verification chain |
| **When to use** | Development, personal projects | Production, compliance-sensitive environments |
| **Difficulty** | Easy (DBeaver UI only) | Requires one terminal command |

For development and personal projects, **Option A is perfectly fine**. The connection is still encrypted — you're just telling the driver "I trust this server, don't verify its certificate chain." This is similar to how many development tools work.

---

## Fix Option A: Skip Certificate Verification (Driver Properties)

This is the **recommended approach for development**. It was the approach used to successfully connect this project.

### Steps

1. In DBeaver's connection editor, go to the **Driver properties** tab (not the SSL tab)

2. **Find or add** these two properties:

   | Property | Value | Meaning |
   |---|---|---|
   | `sslmode` | `require` | Enforce encryption, but don't verify the server's certificate |
   | `sslfactory` | `org.postgresql.ssl.NonValidatingFactory` | Use a socket factory that accepts any certificate |

   To add a property: click the blank row at the bottom, type the property name, then set the value.

3. Go to the **SSL** tab → **uncheck** "Use SSL"

   > This sounds counterintuitive, but DBeaver's "Use SSL" checkbox adds its *own* SSL configuration that conflicts with the driver-level properties we just set. The driver properties take precedence and handle SSL correctly.

4. Click **Test Connection** → you should see **"Connected"**

### What do these properties actually do?

**`sslmode=require`**

The PostgreSQL JDBC driver supports several SSL modes:

| Mode | Encryption | Server identity verified | Use case |
|---|---|---|---|
| `disable` | No | No | Local development only |
| `allow` | Maybe | No | Prefer plain, accept SSL |
| `prefer` | Maybe | No | Prefer SSL, accept plain (default) |
| **`require`** | **Yes** | **No** | **Encrypted but no certificate check** |
| `verify-ca` | Yes | CA only | Verify the server cert is signed by a trusted CA |
| `verify-full` | Yes | CA + hostname | Full verification (most secure) |

`require` means: "I demand encryption, but I don't need to verify who I'm talking to." For Neon, this is fine because:
- The DNS name `ep-xxxxx.neon.tech` resolves to Neon's infrastructure
- An attacker would need to hijack DNS *and* intercept your traffic to perform a man-in-the-middle attack — extremely unlikely in practice

**`sslfactory=org.postgresql.ssl.NonValidatingFactory`**

A **socket factory** is a Java class responsible for creating the encrypted connection. The default factory tries to load `root.crt` and verify the certificate chain. `NonValidatingFactory` creates an encrypted TLS connection but skips certificate validation entirely. Think of it as:

- Default factory: "Encrypt the connection AND verify the server's identity"
- NonValidatingFactory: "Encrypt the connection, but trust whoever answers"

**Why uncheck "Use SSL" in the SSL tab?**

DBeaver has two independent SSL configuration paths:
1. **SSL tab** — DBeaver's own SSL settings (adds parameters like `ssl=true`)
2. **Driver properties tab** — raw JDBC driver parameters

When both are active, they can conflict. By unchecking the SSL tab and setting properties directly, you give the JDBC driver clean, unambiguous instructions.

---

## Fix Option B: Create the Missing root.crt File

This approach **provides the certificate file** that the JDBC driver is looking for, enabling full certificate verification.

### macOS

```bash
# Create the directory the JDBC driver expects
mkdir -p ~/.postgresql

# Export macOS system root CA certificates to root.crt
security find-certificate -a -p \
  /System/Library/Keychains/SystemRootCertificates.keychain \
  > ~/.postgresql/root.crt
```

**What this does:**

- `security find-certificate` — macOS command-line tool for Keychain operations
- `-a` — find **all** certificates (not just the first match)
- `-p` — output in **PEM format** (the text-based certificate format that PostgreSQL expects)
- `/System/Library/Keychains/SystemRootCertificates.keychain` — macOS's built-in collection of ~150 trusted root CA certificates (Apple curates this list)
- `> ~/.postgresql/root.crt` — write them all into the file the JDBC driver looks for

After running this, the JDBC driver can walk the certificate chain: Neon's server cert → intermediate CA → root CA (found in `root.crt`) → trust established.

### Linux (Debian/Ubuntu)

```bash
mkdir -p ~/.postgresql
cp /etc/ssl/certs/ca-certificates.crt ~/.postgresql/root.crt
```

### Windows

```powershell
# In PowerShell
mkdir "$env:APPDATA\postgresql" -Force
# Download Neon's recommended CA bundle, or export from Windows cert store
# See: https://neon.tech/docs/connect/connect-securely
```

### After creating root.crt

1. In DBeaver, go to the **SSL** tab → check **Use SSL**
2. Set **SSL mode** to `require` (or `verify-full` for maximum security)
3. Leave **Root certificate** blank (the driver finds `~/.postgresql/root.crt` automatically)
4. Click **Test Connection** → should see **"Connected"**

---

## Verification & ER Diagram Export

### Test the connection

1. After a successful **Test Connection**, click **Finish** to save the connection
2. In the **Database Navigator** panel (left sidebar), expand your Neon connection:
   ```
   neondb (Neon)
     └── Databases
           └── neondb
                 └── Schemas
                       └── public
                             └── Tables
                                   ├── User
                                   ├── Product
                                   ├── Order
                                   ├── Category
                                   ├── ...
                                   └── (all 24 tables)
   ```
3. Double-click any table to preview its data
4. Check that the tables match what Prisma migrated (this project has 24 models across 8 logical groups: Foundation, User & Auth, Product, Cart, Order & Payment, Review & Wishlist, Inventory, System)

### Generate an ER Diagram

1. In the Database Navigator, right-click on **public** (the schema) → **View Diagram** (or **ER Diagram**)
2. DBeaver generates a visual diagram of all tables and their relationships (foreign keys shown as lines between tables)
3. You can drag tables to rearrange them for readability

### Export the diagram

1. With the ER Diagram tab active, go to **File → Save As** or right-click the diagram → **Save as Image**
2. Choose format:
   - **PNG** — good for sharing, embedding in docs
   - **SVG** — scalable, good for presentations and printing
3. Save to your `docs/` folder for reference

> **Tip:** If the auto-layout is messy, try right-clicking the diagram background → **Arrange** → **All** to auto-arrange, then manually adjust.

---

## Key Concepts Glossary

### SSL/TLS (Secure Sockets Layer / Transport Layer Security)

A cryptographic protocol that provides **encryption** (nobody can read the data in transit) and optionally **authentication** (verifying who you're talking to). TLS is the modern version; "SSL" is still used colloquially. When Neon says "SSL required," they mean "TLS required."

### Certificate

A digital document that binds a public key to an identity (e.g., "this public key belongs to ep-xxxxx.neon.tech"). Certificates are signed by a **Certificate Authority (CA)** to prove they're legitimate.

### Certificate Authority (CA)

An organization trusted to issue certificates. Examples: Let's Encrypt, DigiCert, ISRG. Your OS ships with a list of ~150 trusted root CAs. When a server presents a certificate signed by one of these CAs (or by an intermediate CA chained to a root), your client trusts it.

### root.crt

The file where the PostgreSQL JDBC driver looks for trusted root CA certificates. Located at `~/.postgresql/root.crt` by default. This is a PostgreSQL-specific convention — web browsers use the OS keychain instead.

### sslmode

A PostgreSQL connection parameter that controls SSL behavior. Values range from `disable` (no encryption) to `verify-full` (encryption + full identity verification). See the table in [Option A](#what-do-these-properties-actually-do) for all values.

### JDBC (Java Database Connectivity)

A Java API for connecting to databases. DBeaver uses JDBC drivers to communicate with different database engines. The PostgreSQL JDBC driver (`org.postgresql`) handles the wire protocol, SSL/TLS, authentication, and query execution.

### sslfactory

A JDBC property that specifies which Java class creates the SSL socket. The default factory verifies certificates against `root.crt`. `NonValidatingFactory` skips verification while still encrypting the connection.

### Wire Protocol

The low-level binary format used for communication between a client and a database server. PostgreSQL's wire protocol defines how queries, results, authentication, and errors are transmitted over TCP. The JDBC driver implements this protocol in Java.

### PEM Format

A text-based encoding for certificates. PEM files start with `-----BEGIN CERTIFICATE-----` and end with `-----END CERTIFICATE-----`. The `root.crt` file is in PEM format.

---

## Summary of the Journey

| Step | What happened | Lesson |
|---|---|---|
| 1. Parsed connection string | Extracted host, port, db, user, password from Prisma's `DATABASE_URL` | Connection strings pack all credentials into one URL |
| 2. Created DBeaver connection | Entered the 5 connection fields into DBeaver's PostgreSQL dialog | DBeaver uses JDBC under the hood |
| 3. Hit SSL error | `Could not open SSL root certificate file ~/.postgresql/root.crt` | The JDBC driver doesn't use the OS keychain — it expects its own cert file |
| 4. Fixed with Option A | Set `sslmode=require` and `sslfactory=NonValidatingFactory` in driver properties | You can have encryption without certificate verification — a reasonable trade-off for development |
| 5. Connected successfully | Tables visible, ER Diagram generated | DBeaver can now visualize the full 24-table schema |

---

*Guide written for the Linea Jewelry e-commerce project. macOS M4 Air, DBeaver Community Edition, Neon PostgreSQL.*
