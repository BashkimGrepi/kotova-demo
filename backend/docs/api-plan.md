# API-suunnitelma

## Tietojen haku

| HTTP | Endpoint | Käyttötarkoitus |
| --- | --- | --- |
| `GET` | `/api/employees` | Työntekijät |
| `GET` | `/api/customers` | Asiakkaat |
| `GET` | `/api/shifts` | Suunnittelujakson työvuorot |
| `GET` | `/api/shifts/{id}` | Yksittäinen työvuoro |
| `GET` | `/api/assignments` | Työntekijäkiinnitykset |
| `GET` | `/api/unavailabilities` | Poissaolot |
| `GET` | `/api/planning-board` | Viikoittainen suunnittelunäkymä |

## Toiminnot

| HTTP | Endpoint | Käyttötarkoitus |
| --- | --- | --- |
| `POST` | `/api/assignments` | Manuaalinen työntekijäkiinnitys |
| `DELETE` | `/api/assignments/{id}` | Kiinnityksen poistaminen |
| `POST` | `/api/unavailabilities` | Poissaolon ilmoittaminen |
| `POST` | `/api/optimization/run` | CP-SAT-optimointi |
| `POST` | `/api/optimization/apply` | Optimointituloksen hyväksyminen |
| `POST` | `/api/optimization/explain` | AI-selitys |
| `POST` | `/api/demo/reset` | Demodatan palauttaminen |
