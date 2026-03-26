# Forensic methodology (guidance)

This document explains **how to think about** outputs from **Forensic Audit Inspector** in a **forensic or audit** context. It does **not** replace organizational policy, legal advice, or a qualified examiner’s judgment.

## What the tool provides

| Output | Meaning |
|--------|---------|
| **SHA-256** | Cryptographic hash of the file’s **bytes** at the time of reading. Useful for **integrity** (“is this the same file as before?”) when combined with proper handling and recording. |
| **ExifTool tags** | **Embedded** metadata reported by ExifTool (names depend on `-G1` groups). Values reflect what producers stored in the file or what ExifTool **derives**. |
| **Extracted at (UTC)** | When **this tool** ran on **your machine**, not necessarily when the file was created or last edited. |
| **Reports** | **Human-readable** exports for review; they are **derived** from the same extraction run when you use both exports in one session with the same `generatedAt`. |

```mermaid
flowchart LR
  A[Original evidence] --> B[Secure copy / working copy]
  B --> C[Forensic Audit Inspector]
  C --> D[Hashes + metadata]
  D --> E[Excel / PDF + notes]
  E --> F[Opinion / report by qualified person]

  POL[Policy / chain of custody] -.-> B
  POL -.-> F
```

## What the tool does **not** provide

- A **legal** or **court-ready** conclusion that a file was **tampered with** or **authentic**.
- **Timeline reconstruction** across an enterprise without correlating other evidence.
- **Recovery** of deleted content, **password** bypass, or **malware** analysis.

## Interpretation guidelines

1. **Corroborate** important dates (CreateDate, ModifyDate, XMP, EXIF, PDF dates) with **each other**, with **filesystem** timestamps (where policy allows), and with **application logs** or **backups** where available.
2. **Producer / Software** fields show **which tools claimed** to touch the file; they can be **missing**, **generic**, or **misleading** if a middle step stripped or rewrote metadata.
3. **Hashes** must be tied to a **specific** file instance (path + time + custodian). Record who ran the tool and where outputs were stored.
4. **Pretty-printed JSON** in values is for **readability** only; the underlying meaning is still defined by the **schema** of that tag for that **format**.

## Chain of custody (high level)

Typical elements (adapt to your jurisdiction and policy):

- **Seize** or **receive** media under documented authority.
- **Hash** evidence (or working copies) with **approved** tools and **document** results.
- **Restrict** access; **log** who runs tools and when.
- **Preserve** originals; work on **copies** when possible.
- **Explain** limitations of each tool in written findings.

This application is one **small** step in that chain: metadata extraction and **optional** byte hashing for files you explicitly select.

## When to escalate

Engage qualified **digital forensics** or **legal** teams when:

- Outcomes affect **rights**, **regulatory** findings, or **litigation**.
- Files may contain **malware** or **classified** data requiring special handling.
- You need **write-blocked** imaging, **verification** against golden images, or **expert** testimony.

## Related documents

- [USER_GUIDE.md](./USER_GUIDE.md) — operational steps in the UI
- [SECURITY.md](./SECURITY.md) — data handling and environment
- [ARCHITECTURE.md](./ARCHITECTURE.md) — how extraction is implemented
