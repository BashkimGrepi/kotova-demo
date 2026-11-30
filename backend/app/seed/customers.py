from sqlalchemy.orm import Session

from app.models.customer import Customer


def seed_customers(db: Session) -> list[Customer]:
    data = [
        ("Nordic Business Center", "Esimerkkikatu 1, Helsinki"),
        ("Central Office Park", "Esimerkkikatu 2, Helsinki"),
        ("Aurora Shopping Center", "Esimerkkikatu 3, Helsinki"),
        ("Helsinki Fitness Club", "Esimerkkikatu 4, Helsinki"),
        ("Westside Apartments", "Esimerkkikatu 5, Espoo"),
        ("Metro Medical Center", "Esimerkkikatu 6, Helsinki"),
        ("Harbor Hotel", "Esimerkkikatu 7, Helsinki"),
        ("North Logistics", "Esimerkkikatu 8, Vantaa"),
        ("City Dental Clinic", "Esimerkkikatu 9, Helsinki"),
        ("Greenwood Offices", "Esimerkkikatu 10, Espoo"),
    ]

    customers = [
        Customer(name=name, address=address)
        for name, address in data
    ]

    db.add_all(customers)
    db.flush()

    return customers