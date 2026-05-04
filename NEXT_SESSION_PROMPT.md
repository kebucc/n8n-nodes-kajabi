# Prompt per continuare nella prossima sessione

Copia e incolla questo prompt:

---

## Contesto

Ho creato un pacchetto n8n community node per Kajabi API chiamato `@revobus/n8n-nodes-kajabi`.

Il pacchetto è completo e si trova in:
```
d:\K-TUF-REPOSITORY\BkLAb\_n8n_WorkFlow_Builder\n8n-nodes-kajabi\
```

### Struttura del pacchetto:
- **credentials/**: KajabiApi.credentials.ts, KajabiOAuth2Api.credentials.ts
- **nodes/Kajabi/**: Nodo principale con 12 risorse (Contact, Customer, Offer, Course, Form, etc.)
- **nodes/KajabiTrigger/**: Trigger webhook per form submissions
- **package.json**: Configurato come `@revobus/n8n-nodes-kajabi`

### Risorse API supportate:
- Contact (10 operazioni: CRUD + tags + offers)
- Customer (6 operazioni)
- Offer, Course, Form, FormSubmission, BlogPost, LandingPage, Payout, ContactTag, ContactNote, User

## Cosa fare

1. **Installa dipendenze**: `npm install`
2. **Compila**: `npm run build`
3. **Se ci sono errori di lint/TypeScript**: correggili
4. **Pubblica su npm**: `npm publish --access public`

Il mio username npm è: `revobus`

## Riferimenti
- Guida API Kajabi: `KAJABI_API_GUIDE.md`
- Guida community nodes: `n8n-community-nodes-complete-guide.md`
- Icona: `kajabi.png` (già convertita in SVG nel pacchetto)

---

## Comandi da eseguire

```bash
cd "d:\K-TUF-REPOSITORY\BkLAb\_n8n_WorkFlow_Builder\n8n-nodes-kajabi"
npm install
npm run build
npm login  # username: revobus
npm publish --access public
```

Dopo la pubblicazione, in n8n su Elestio installerò il nodo da:
**Settings → Community Nodes → Install → `@revobus/n8n-nodes-kajabi`**
