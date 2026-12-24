# Deus Search

[![CI](https://github.com/deus-intus/Deus-Search/actions/workflows/ci.yml/badge.svg)](https://github.com/deus-intus/Deus-Search/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/deus-intus/Deus-Search)](https://github.com/deus-intus/Deus-Search/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Search and vault-inspection workspace with source filtering, citation helpers, and a TypeScript/Vite frontend.

## Quick Start
```bash
bun install
cp .env.example .env
bun run dev
```

## Security & Data Boundaries
| Surface | Default | External Key Required |
| :--- | :--- | :--- |
| Health check (`/api/health`) | Local Express route | No |
| Live search (`/api/search`) | Grounded web search | Yes (`GEMINI_API_KEY`) |
| Vault & citations (`src/engine/*`) | Local/client-side | No |

## Verification
```bash
bun run lint
bun run build
```
