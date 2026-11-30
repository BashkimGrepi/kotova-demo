# Tietokanta-arkkitehtuuri

Tämä kaavio kuvaa `backend/app/models`-hakemiston SQLAlchemy-mallien tauluja, avaimia ja suhteita.

```mermaid
erDiagram
    CUSTOMERS {
        int id PK
        varchar name
        varchar address
    }

    EMPLOYEES {
        int id PK
        varchar name
        varchar email UK
        int target_weekly_minutes
        int max_weekly_minutes
        jsonb skills
        boolean is_active
    }

    SHIFTS {
        int id PK
        int customer_id FK
        datetime start_time
        datetime end_time
        enum required_skill
        int required_employees
        enum status
    }

    ASSIGNMENTS {
        int id PK
        int shift_id FK
        int employee_id FK
        datetime created_at
    }

    UNAVAILABILITIES {
        int id PK
        int employee_id FK
        datetime start_time
        datetime end_time
        varchar reason
    }

    CUSTOMERS ||--o{ SHIFTS : tilaa
    SHIFTS ||--o{ ASSIGNMENTS : sisältää
    EMPLOYEES ||--o{ ASSIGNMENTS : saa
    EMPLOYEES ||--o{ UNAVAILABILITIES : ilmoittaa
```

## Suhteet ja avaimet

- Yhdellä asiakkaalla voi olla monta työvuoroa. Jokaisella työvuorolla on pakollinen `customer_id`.
- Työvuorolla voi olla monta työntekijäkiinnitystä. Jokainen kiinnitys viittaa yhteen työvuoroon ja yhteen työntekijään.
- Yhdellä työntekijällä voi olla monta kiinnitystä ja poissaoloa.
- `assignments`-taulun yhdistelmärajoite `(shift_id, employee_id)` estää saman työntekijän kiinnittämisen samaan työvuoroon useammin kuin kerran.
- Työvuoron poistaminen poistaa siihen liittyvät kiinnitykset (`shift_id` käyttää `ON DELETE CASCADE`).

## Mallien tarkistus

`Customer`–`Shift`- ja `Shift`–`Assignment`-suhteiden molemmat `back_populates`-päät vastaavat toisiaan. `Shift.assignment` on monen kiinnityksen lista; suhteen nimi on yksikössä, vaikka sisältö on monikollinen.

`Assignment.employee` ja `Unavailability.employee` viittaavat `Employee`-mallin käänteisiin suhteisiin (`assignments` ja `unavailabilities`), mutta niitä ei tällä hetkellä ole määritelty `Employee`-mallissa. Lisäämättä niitä SQLAlchemy-suhteiden määrittelyt eivät ole keskenään yhtenevät, vaikka vierasavaimet kuvaavat tietokantatason suhteet.

## Rajoitteet ja tyypit

- Työvuoron `end_time` on oltava `start_time`-arvoa myöhempi.
- `required_employees`-arvon on oltava vähintään 1.
- Työntekijän tavoiteviikkotyöajan on oltava vähintään 0, enimmäisviikkotyöajan yli 0 ja tavoitteen enimmäisarvoa pienempi tai yhtä suuri.
- Työvuoron `required_skill` käyttää `CleaningSkill`-enumia (`BASIC`, `DEEP_CLEANING`, `SPECIALIZED`).
- Työvuoron `status` käyttää `ShiftStatus`-enumia (`PENDING`, `COMPLETED`, `CANCELLED`).
- Työntekijän `skills` tallennetaan PostgreSQL:n `JSONB`-tyyppiseen sarakkeeseen. Työntekijän sähköposti on yksilöllinen.
