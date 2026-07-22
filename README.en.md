<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

# Fanqie Creator Tools

Playwright automation for the Fanqie Novel creator dashboard. It can persist an authenticated browser session, list books and chapters, open the author workspace, and assist with chapter publishing.

## Features

- QR-code or password login with persisted authentication state
- Book and chapter listing
- Structured chapter publishing from JSON
- Required content-risk review and publishing settings
- Optional AI-assisted-creation selection

## Requirements

- Node.js 20+
- macOS, Linux, or Windows
- A valid Fanqie Novel creator account

## Installation

```bash
git clone https://github.com/rfdiosuao/fanqie-creator-tools.git
cd fanqie-creator-tools
npm install
```

## Quick Start

Authenticate once and save the browser state:

```bash
npm run auth
```

List your works:

```bash
npm run works
```

Publish a chapter from a JSON file:

```bash
npm run chapter:publish chapter.json
```

Use [`chapter.example.json`](chapter.example.json) as the schema reference. Chapter titles must be unique, content must meet the platform's length and originality requirements, and the risk-review step cannot be skipped.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run auth` | Sign in and persist authentication state |
| `npm run works` | List available books |
| `npm run view` | Open the creator dashboard |
| `npm run chapter:publish <file>` | Publish a chapter from JSON |
| `npm run book:create` | Start the book-creation flow |

## Responsible Use

This project is for learning and personal workflow assistance. Follow Fanqie's platform rules, do not use it for bulk posting or artificial traffic, and keep account credentials and unpublished content out of commits and logs.

## Contributing

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
