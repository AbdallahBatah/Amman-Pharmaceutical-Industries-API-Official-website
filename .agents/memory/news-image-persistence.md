---
name: Uploaded news image persistence
description: Why admin news uploads use the existing database record rather than filesystem paths
---

Keep administrator-uploaded news images independent of the web server's local filesystem. Existing packaged news image paths should continue to work.

**Why:** Autoscale instances do not share a durable local uploads directory. App Storage was investigated but no bucket was associated with this project, so its SDK could not list or upload objects. The news table already has a text image field, making compressed image data stored with each article a schema-compatible solution across the separate development and production databases.

**How to apply:** For changes to admin-uploaded news media, preserve durable storage and return a lightweight image URL from list/detail APIs rather than serializing the stored bytes to browsers. If an App Storage bucket is later provisioned, move new media there deliberately and retain serving support for existing database-backed images and packaged file paths.