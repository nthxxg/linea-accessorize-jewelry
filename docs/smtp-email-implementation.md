# SMTP Email Implementation Guide

A comprehensive guide to understanding SMTP, implementing email in a Node.js backend, and securing your email credentials. Written for developers with no prior email protocol knowledge.

---

## Table of Contents

1. [How SMTP Protocol Works](#1-how-smtp-protocol-works)
2. [Implementation Steps](#2-implementation-steps)
3. [Security Best Practices](#3-security-best-practices)

---

## 1. How SMTP Protocol Works

### 1.1 What is SMTP?

**SMTP** stands for **Simple Mail Transfer Protocol**. It's the standard protocol used to **send** emails across the internet. Think of it like the postal service for digital mail — it defines how email messages travel from sender to recipient.

SMTP was first defined in 1982 (RFC 821) and has been updated several times since. The current standard is RFC 5321.

### 1.2 SMTP Port Numbers

| Port | Purpose | Encryption |
|------|---------|------------|
| **25** | Server-to-server relay (MTA to MTA). Most ISPs block this for end users. | None (or STARTTLS upgrade) |
| **465** | SMTP over implicit TLS (SMTPS). The connection is encrypted from the start. | TLS from connection start |
| **587** | Mail submission port. The **recommended port** for applications sending email. Uses STARTTLS to upgrade to encryption. | STARTTLS (upgrades to TLS) |

**For your application, use port 587** — it's the standard submission port that supports STARTTLS encryption.

### 1.3 The SMTP Handshake (Conversation)

When your application sends an email, it has a "conversation" with the mail server. Here's what happens step by step:

```
Client connects to mail server on port 587

Server: 220 smtp.gmail.com ESMTP ready
Client: EHLO myapp.com              ← "Hello, I'm myapp.com"
Server: 250-smtp.gmail.com Hello    ← "Hello! Here's what I support..."
        250-STARTTLS                ← "I support encryption"
        250 AUTH LOGIN PLAIN        ← "I support authentication"

Client: STARTTLS                    ← "Let's encrypt this connection"
Server: 220 Ready to start TLS     ← "OK, switching to encrypted"
  [TLS handshake happens — connection is now encrypted]

Client: AUTH LOGIN                  ← "I want to log in"
Server: 334 VXNlcm5hbWU6           ← "Send username" (base64)
Client: dXNlckBnbWFpbC5jb20=       ← username in base64
Server: 334 UGFzc3dvcmQ6           ← "Send password" (base64)
Client: bXlhcHBwYXNzd29yZA==       ← password in base64
Server: 235 Authentication successful

Client: MAIL FROM:<noreply@myapp.com>    ← "I'm sending from this address"
Server: 250 OK

Client: RCPT TO:<customer@gmail.com>     ← "Send it to this address"
Server: 250 OK

Client: DATA                              ← "Here comes the email content"
Server: 354 Start mail input
Client: Subject: Password Reset
        Content-Type: text/html

        <h1>Reset your password</h1>
        <p>Click the link below...</p>
        .                                 ← Single dot = end of message
Server: 250 OK, message queued

Client: QUIT                              ← "Goodbye"
Server: 221 Bye
```

### 1.4 The Email Delivery Chain

An email travels through several systems before reaching the recipient:

```
[Your App] → [MSA] → [MTA] → ... → [MTA] → [MDA] → [Recipient's Inbox]
```

| Acronym | Full Name | Role | Example |
|---------|-----------|------|---------|
| **MUA** | Mail User Agent | The application that composes/reads email | Your Node.js app, Gmail web UI, Outlook |
| **MSA** | Mail Submission Agent | Accepts email from authenticated users (port 587) | Gmail's smtp.gmail.com |
| **MTA** | Mail Transfer Agent | Routes email between servers (port 25) | Gmail's internal servers, Postfix |
| **MDA** | Mail Delivery Agent | Places email into the recipient's mailbox | Dovecot, Gmail's storage system |

**In our case:**
1. Our Node.js app (MUA) connects to Gmail SMTP (MSA) on port 587
2. Gmail's servers (MTA) look up the recipient's mail server via DNS (MX records)
3. Gmail delivers the email to the recipient's MTA
4. The recipient's MDA stores it in their inbox
5. The recipient reads it with their MUA (Gmail, Outlook, etc.)

### 1.5 TLS and STARTTLS Encryption

- **TLS (Transport Layer Security):** Encrypts the connection so no one can read the email in transit
- **STARTTLS:** A command that "upgrades" a plain-text connection to an encrypted one. Used on port 587
- **Implicit TLS (SMTPS):** The connection starts encrypted immediately. Used on port 465

**Always use encryption.** Without it, your SMTP credentials and email content travel in plain text, readable by anyone monitoring the network.

### 1.6 SMTP vs IMAP/POP3

| Protocol | Direction | Purpose |
|----------|-----------|---------|
| **SMTP** | Outgoing | **Sending** email from your app to the mail server |
| **IMAP** | Incoming | **Reading** email from a mailbox (syncs across devices) |
| **POP3** | Incoming | **Downloading** email from a mailbox (usually deletes from server) |

**Our application only needs SMTP** — we're sending emails (password resets, verification), not reading a mailbox.

---

## 2. Implementation Steps

### 2.1 Choosing an SMTP Provider

#### Option A: Gmail SMTP (Production-ready, free for low volume)

- **Host:** `smtp.gmail.com`
- **Port:** `587`
- **Auth:** Your Gmail address + an **App Password** (NOT your real password)
- **Limit:** ~500 emails/day for free Gmail accounts
- **Setup:** Enable 2-Factor Authentication on your Google account, then generate an App Password at https://myaccount.google.com/apppasswords

#### Option B: Ethereal (Development/testing only)

- **What:** A fake SMTP service by Nodemailer — emails are captured but never delivered
- **Why:** Perfect for development. No real emails sent, but you can view them in a web browser
- **How:** Nodemailer can auto-create Ethereal test accounts with `nodemailer.createTestAccount()`

#### Other options (for scaling)

- **SendGrid, Mailgun, Amazon SES** — for high-volume production use
- **Resend, Postmark** — modern email APIs with good developer experience

### 2.2 Nodemailer Setup

[Nodemailer](https://nodemailer.com/) is the most popular Node.js library for sending emails. It handles the entire SMTP conversation for you.

```typescript
import nodemailer from 'nodemailer';

// Create a reusable transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,        // false = use STARTTLS on port 587
  auth: {
    user: 'your-email@gmail.com',
    pass: 'your-app-password',   // NOT your real Gmail password!
  },
});

// Send an email
await transporter.sendMail({
  from: '"Linea Jewelry" <noreply@lineajewelry.com>',
  to: 'customer@example.com',
  subject: 'Reset Your Password',
  text: 'Click this link to reset...',    // Plain text fallback
  html: '<h1>Reset Your Password</h1>...' // HTML version
});
```

### 2.3 Token Generation: Database vs JWT

When a user requests a password reset, we need to generate a **token** — a unique, unguessable string that proves they own the email. There are two approaches:

#### Approach A: Cryptographically Random Token + Database (Recommended)

```typescript
import crypto from 'crypto';
const token = crypto.randomBytes(32).toString('hex');
// Store in database: { token, userId, expiresAt, usedAt }
```

| Pros | Cons |
|------|------|
| Can be invalidated immediately (single-use) | Requires a database table |
| Can track usage (was it used? when?) | Extra DB query on verification |
| No secret key to protect | |
| Shorter tokens possible | |

#### Approach B: Stateless JWT Token

```typescript
import jwt from 'jsonwebtoken';
const token = jwt.sign({ userId, email }, SECRET, { expiresIn: '15m' });
```

| Pros | Cons |
|------|------|
| No database table needed | Cannot be invalidated before expiry |
| Self-contained (no DB lookup) | Longer token strings in URLs |
| | If SECRET leaks, all tokens are forged |
| | Cannot enforce single-use without DB |

**We chose Approach A** because single-use enforcement and immediate invalidation are important for password reset security.

### 2.4 Email Template Structure

Always provide both HTML and plain text versions:

```typescript
function passwordResetEmail(resetUrl: string) {
  return {
    subject: 'Reset Your Password - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333;">Reset Your Password</h1>
        <p>You requested a password reset. Click the button below:</p>
        <a href="${resetUrl}"
           style="display: inline-block; padding: 12px 24px;
                  background: #333; color: #fff; text-decoration: none;">
          Reset Password
        </a>
        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          This link expires in 15 minutes. If you didn't request this, ignore this email.
        </p>
      </div>
    `,
    text: `Reset your password by visiting: ${resetUrl}\n\nThis link expires in 15 minutes.`,
  };
}
```

**Why both formats?**
- HTML: Rich formatting, buttons, branding
- Plain text: Fallback for email clients that don't render HTML, screen readers, and security-conscious users

### 2.5 Complete Flow Diagrams

#### Password Reset Flow

```
User                    Frontend                Backend               Database          Email
 |                        |                       |                      |                |
 |-- Clicks "Forgot" --> |                       |                      |                |
 |                       |-- POST /forgot -----> |                      |                |
 |                       |                       |-- Find user -------> |                |
 |                       |                       |<-- User found ------- |                |
 |                       |                       |-- Delete old tokens-> |                |
 |                       |                       |-- Store new token --> |                |
 |                       |                       |-- Send reset email ---|--------------> |
 |                       |<-- "Check email" ---- |                      |                |
 |<-- Shows success ---- |                       |                      |                |
 |                        |                       |                      |                |
 |-- Clicks email link ->|                       |                      |                |
 |                       |-- Shows new pw form   |                      |                |
 |-- Enters new pw ----->|                       |                      |                |
 |                       |-- POST /reset ------> |                      |                |
 |                       |                       |-- Lookup token ----> |                |
 |                       |                       |<-- Token valid ------ |                |
 |                       |                       |-- Update password --> |                |
 |                       |                       |-- Mark token used --> |                |
 |                       |                       |-- Delete sessions --> |                |
 |                       |<-- "Password reset" - |                      |                |
 |<-- Redirect signin -- |                       |                      |                |
```

#### Email Verification Flow (Signup)

```
User                    Frontend                Backend               Database          Email
 |                        |                       |                      |                |
 |-- Fills signup form ->|                       |                      |                |
 |                       |-- POST /signup ------> |                      |                |
 |                       |                       |-- Create user -----> |                |
 |                       |                       |-- Store verify token>|                |
 |                       |                       |-- Send verify email -|--------------> |
 |                       |<-- { user, token } --- |                      |                |
 |<-- Logged in, banner: "Verify your email"     |                      |                |
 |                        |                       |                      |                |
 |-- Clicks email link ->|                       |                      |                |
 |                       |-- POST /verify-email ->|                      |                |
 |                       |                       |-- Lookup token ----> |                |
 |                       |                       |<-- Token valid ------ |                |
 |                       |                       |-- Set emailVerifiedAt>|                |
 |                       |                       |-- Mark token used --> |                |
 |                       |<-- "Email verified" -- |                      |                |
 |<-- Shows success ---- |                       |                      |                |
```

---

## 3. Security Best Practices

### 3.1 Credential Protection

**Never hardcode SMTP credentials in source code.** Use environment variables:

```bash
# .env (NEVER commit this file)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Linea Jewelry <noreply@lineajewelry.com>"
```

```typescript
// config/env.ts — reads from environment
export const env = {
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587'),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || '',
};
```

**Ensure `.env` is in `.gitignore`:**

```gitignore
# Environment files — NEVER commit these
.env
.env.local
.env.production
```

### 3.2 The GitHub Bot Scraping Problem

This is one of the most common ways developers leak credentials:

1. Developer hardcodes an API key or SMTP password in source code
2. Developer commits and pushes to a **public** GitHub repository
3. **Within seconds**, automated bots scrape the commit for patterns matching API keys, passwords, and tokens
4. Bots use the stolen credentials to send spam, access accounts, or rack up cloud bills

**This is not hypothetical.** GitHub reports that millions of secrets are leaked in public repos every year. Bots operate 24/7 and find new secrets within minutes of them being pushed.

#### How to protect yourself:

1. **Always use environment variables** — credentials live in `.env`, which is gitignored
2. **Use `.env.example`** with placeholder values (committed to git) so other developers know what vars to set
3. **Review diffs before committing** — `git diff` to check you're not including secrets
4. **If you accidentally push a secret:**
   - **Revoke it immediately** — change the password, regenerate the API key
   - Removing the commit from git history is NOT enough (bots already scraped it)
   - The secret is compromised forever once pushed — always revoke and rotate

### 3.3 App Passwords vs Real Passwords

When using Gmail SMTP, **never use your actual Gmail password**. Instead, use an App Password:

| | Real Password | App Password |
|--|--------------|--------------|
| **Access** | Full Google account (email, Drive, etc.) | Only the specific app (SMTP) |
| **2FA** | Required for App Passwords | N/A |
| **Revocation** | Changes all access | Revoke only this app |
| **Format** | Your chosen password | 16-character generated string |

**How to create an App Password:**
1. Go to https://myaccount.google.com/security
2. Enable **2-Step Verification** (required)
3. Go to https://myaccount.google.com/apppasswords
4. Select "Mail" and your device
5. Google generates a 16-character password — use THIS in your `SMTP_PASS`

**If the App Password is compromised:** Revoke it from the same page. Your real Gmail password and other apps are unaffected.

### 3.4 Token Security

| Measure | Why |
|---------|-----|
| **`crypto.randomBytes(32)`** | 256 bits of entropy. Impossible to guess (2^256 possibilities). |
| **Single-use tokens** | After a token is used, mark it `usedAt` so it can't be replayed. |
| **Short expiry** | Password reset: 15 minutes. Email verification: 24 hours. Limits the window of attack. |
| **No email enumeration** | The `/forgot-password` endpoint returns the same message whether the email exists or not. This prevents attackers from discovering which emails are registered. |
| **Delete old tokens** | When generating a new reset token, delete any existing ones for that user. Only one valid token at a time. |

### 3.5 Rate Limiting

Without rate limiting, an attacker could:
- **Spam reset emails** to a victim's inbox (email bombing)
- **Brute-force tokens** by guessing random values
- **Overload your SMTP quota** and get your account suspended

```typescript
import rateLimit from 'express-rate-limit';

const emailRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15-minute window
  max: 3,                     // Max 3 requests per window per IP
  message: { success: false, message: 'Too many requests. Try again later.' },
});

// Apply to email-sending endpoints
router.post('/forgot-password', emailRateLimiter, controller.forgotPassword);
router.post('/resend-verification', emailRateLimiter, controller.resendVerification);
```

### 3.6 HTTPS for Email Links

Email links must use HTTPS in production:

```
# Development
FRONTEND_URL=http://localhost:8080

# Production
FRONTEND_URL=https://www.lineajewelry.com
```

If the link uses HTTP, an attacker on the same network could intercept the reset token via a man-in-the-middle attack.

### 3.7 Secret Scanning Tools

#### GitHub Secret Scanning (built-in)
- GitHub automatically scans public repos for known secret patterns
- Alerts you if a secret is found
- Enable it: Repository Settings > Security > Secret scanning

#### Gitleaks (pre-commit hook)
A tool that scans your commits for secrets before they're pushed:

```bash
# Install
brew install gitleaks

# Scan existing repo
gitleaks detect --source . --verbose

# Use as pre-commit hook (in .pre-commit-config.yaml)
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.0
    hooks:
      - id: gitleaks
```

#### `.gitleaks.toml` (custom rules)
Create this file to define what patterns to look for or ignore:

```toml
[allowlist]
description = "Allow test fixtures"
paths = [
  '''tests/fixtures/''',
]
```

---

## Summary

| Topic | Key Takeaway |
|-------|-------------|
| SMTP | Protocol for **sending** email. Use port 587 with STARTTLS. |
| Nodemailer | Node.js library that handles the SMTP conversation for you. |
| Tokens | Use `crypto.randomBytes(32)` + database storage for reset/verify tokens. |
| Templates | Always include both HTML and plain text versions. |
| Credentials | **Never** in source code. `.env` + `.gitignore`. App Passwords for Gmail. |
| GitHub bots | Secrets pushed to public repos are scraped within seconds. Always revoke if leaked. |
| Rate limiting | 3 requests per 15 minutes on email endpoints. Prevents abuse. |
| HTTPS | All email links must use HTTPS in production. |
