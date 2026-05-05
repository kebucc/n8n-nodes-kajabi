# Prossima sessione — pubblicazione `@bubotek/n8n-nodes-kajabi` v1.4.0

## Contesto

Pacchetto n8n community node per Kajabi API, versione **1.4.0** (audit-driven release), pronto per la pubblicazione.

Path: `d:\K-TUF-REPOSITORY\BkLAb\_n8n_WorkFlow_Kajabi\n8n-nodes-kajabi\`
NPM scope: `@bubotek/n8n-nodes-kajabi` (account `bubotek`).

## Cosa contiene la 1.4.0

- **3 nodi**: `Kajabi`, `KajabiTrigger`, `KajabiContactTrigger` (icona aggiornata `kajabi.png` 92 KB).
- **2 credentials**: `KajabiApi` (Bearer), `KajabiOAuth2Api` (Client Credentials).
- **19 resources / ~65 operations**: Contact (full CRUD + relationships), ContactNote (full CRUD), ContactTag, Customer, Offer, Course, Form, FormSubmission, BlogPost, LandingPage, Payout, Site, Product, Purchase (con cancel/deactivate/reactivate), Order, OrderItem, Transaction, Webhook (CRUD), CustomField, User (`/v1/me` + `/v1/version`).
- **Trigger webhook**: 6 eventi auto-registrabili (`tagAdded`, `tagRemoved`, `formSubmission`, `purchase`, `paymentSucceeded`, `orderCreated`) + `anyWebhook` catch-all. Opzioni di sicurezza: shared-token e IP allowlist.
- **JSON:API features** su tutti i `Get Many`: Return All (auto-pagination via `links.next`), Sort multi-campo, Sparse Fields, Include.

Vedi [CHANGELOG.md](CHANGELOG.md) per la lista completa di fix e feature.

## Stato build

- `tsc` ✅ pulito
- `eslint` ✅ pulito (1 warning innocuo su `package.json`)
- `gulp build:icons` ✅ PNG copiati
- `npm pack --dry-run` ✅ 114 file, 306 KB, tarball `bubotek-n8n-nodes-kajabi-1.4.0.tgz`

## Comandi per pubblicare

```powershell
cd "d:\K-TUF-REPOSITORY\BkLAb\_n8n_WorkFlow_Kajabi\n8n-nodes-kajabi"
npm install   # se node_modules non è fresco
npm run build
npm login     # username: bubotek
npm publish --access public
```

## Dopo la pubblicazione

In n8n (Cloud o Elestio) → **Settings → Community Nodes → Install** → `@bubotek/n8n-nodes-kajabi`.

## Riferimenti

- [README.md](README.md) — operazioni e UX.
- [CHANGELOG.md](CHANGELOG.md) — diff completo dalla 1.1.3.
- [../KAJABI_API_GUIDE.md](../KAJABI_API_GUIDE.md) — reference Kajabi API V1 (aggiornato a 1.4.0).
- [../AUDIT_KAJABI_REPORT.md](../AUDIT_KAJABI_REPORT.md) — audit completo (10 agenti) che ha guidato questa release.
