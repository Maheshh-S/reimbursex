---
title: Privacy Policy
version: 2026-11-30
summary: How ReimburseX collects, processes, and protects personal and financial data in accordance with Indian data protection standards.
---

# Privacy Policy

## 1. Data Controller

ReimburseX is operated by Mahesh S (Bengaluru, India).  
For privacy inquiries, contact: [support@maheshs.site](mailto:support@maheshs.site).

## 2. Data We Process

When you use ReimburseX, we process only the information required to operate the expense management workflow:

- **Account Information**: Your name, email address, and authentication metadata.
- **Expense Reports & Receipts**: Titles, descriptions, amounts in INR (`₹`), travel distances, meal allowances, and uploaded receipt attachments.
- **Payout & Banking Details**: Bank account numbers, IFSC codes, and UPI IDs, stored using field-level AES-256 encryption.

## 3. Data Storage & Security

- Database records are hosted on managed PostgreSQL (Neon, AWS us-east-2).
- Receipt attachments are stored in private S3-compatible object storage.
- Transactional emails (magic links, invitations, report status updates) are delivered via Resend.
- Banking details are encrypted at rest and never exposed in plain logs.

## 4. Your Rights

You may request access to, correction of, or deletion of your personal data at any time by contacting your organization administrator or emailing [support@maheshs.site](mailto:support@maheshs.site).
