# Tworzenie zgłoszeń serwisowych

Formularz `/serwis` korzysta z endpointów Next.js i serwerowego Firebase Admin SDK.
Operacja `CreateServiceTicket` pozostaje chroniona przez `@auth(level: NO_ACCESS)`.
W tym etapie nie dodajemy listy zgłoszeń, szczegółów ani obsługi pracy technika.

## Wymagania uruchomienia

- `SESSION_SECRET` (co najmniej 32 znaki) i poświadczenia Firebase Admin zgodnie z README.
- Wdrożone istniejące operacje Data Connect: `GetUserByEmail`, `ListServiceTypes`, `CreateServiceTicket`.
- Aktywne konto w tabeli `users` oraz przynajmniej jeden aktywny rekord `service_types`.
  API nie tworzy przykładowych usług automatycznie; przy pustej tabeli formularz pokazuje brak usług.
- Ponowne logowanie po aktualizacji: nowe sesje zawierają `User.id` w podpisanym polu JWT `sub`.
  Starsze sesje nadal działają w aplikacji, ale nie pozwalają tworzyć zgłoszeń.

Ten etap nie zmienia schematu bazy ani sygnatur operacji Data Connect i nie wymaga
regeneracji SDK. Samo zbudowanie aplikacji nie wdraża konektora do Firebase.

Administrator logujący się przez `ADMIN_USERNAME` / `ADMIN_PASSWORD` pozostaje
kontem administracyjnym bez powiązania z rekordem `User`. Taka sesja nie może
utworzyć zgłoszenia. Konto z bazy, niezależnie od roli, tworzy zgłoszenie dla siebie.

## GET /api/v1/service-types

Publiczny odczyt aktywnych usług z operacji `ListServiceTypes`.

```json
{
  "data": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "name": "Diagnostyka",
      "description": null,
      "basePrice": 0,
      "completionDate": null
    }
  ]
}
```

Przykład przedstawia kształt odpowiedzi, nie dane dodawane przez aplikację.
Pusta lista to `200` z `data: []`. Błąd dostępu do bazy daje `503 service_unavailable`.

## POST /api/v1/service-tickets

Wymaga cookie `pcmaker_session` oraz `Content-Type: application/json`.

```json
{
  "serviceTypeId": "22222222-2222-4222-8222-222222222222",
  "title": "Komputer nie uruchamia się",
  "description": "Po naciśnięciu przycisku zasilania brak reakcji.",
  "deviceName": "Komputer biurowy",
  "deviceSerialNumber": "ABC123",
  "priority": "URGENT"
}
```

| Pole | Reguły |
| --- | --- |
| `serviceTypeId` | Wymagany UUID aktywnej usługi |
| `title` | Wymagany tekst, maks. 200 znaków |
| `description` | Wymagany tekst, maks. 2000 znaków |
| `deviceName` | Opcjonalny tekst, maks. 200 znaków |
| `deviceSerialNumber` | Opcjonalny tekst, maks. 100 znaków |
| `priority` | `LOW`, `NORMAL`, `HIGH`, `URGENT`; domyślnie `NORMAL` |

Teksty są przycinane z białych znaków na początku i końcu; wymagane pola nie mogą
być puste. Dodatkowe pola, np. `clientId`, `status`, `ticketNumber`, są odrzucane.
Serwer ponownie sprawdza aktywność konta oraz zgodność jego UUID z podpisaną sesją.
Właściciel pochodzi wyłącznie z tej weryfikacji. Status początkowy `NEW` i data
utworzenia są ustawiane przez domyślne wartości modelu bazy.

Numer `SRV-` + 24 znaki szesnastkowe jest generowany kryptograficznie po stronie
serwera. Unikalność jest dodatkowo wymuszana przez ograniczenie bazy.

Odpowiedź `201 Created`:

```json
{
  "data": {
    "id": "33333333-3333-4333-8333-333333333333",
    "ticketNumber": "SRV-3A119AFB92A29CDF65B47D12",
    "status": "NEW"
  }
}
```

| Kod HTTP | Znaczenie |
| --- | --- |
| `400` | Niepoprawny JSON, walidacja pól lub niedostępny typ usługi |
| `401` | Brak poprawnej sesji / sesja wygasła |
| `403` | Brak powiązania konta z bazą, nieaktywne/usunięte konto, niezgodność UUID lub żądanie cross-site |
| `415` | Inny format niż JSON |
| `503` | Nie udało się potwierdzić operacji w Data Connect |

Błędy mają `error`, `message` i opcjonalne `fields` z komunikatami dla pól formularza.
API nie zwraca hasha hasła ani innych danych odczytanych podczas weryfikacji konta.

## Formularz i drafty

Typ usługi jest wybierany z bazy, a nie z dawnej listy kategorii. Priorytet
„Krytyczny” odpowiada `URGENT`. Tytuł, typ usługi i opis są wymagane; dane urządzenia
są opcjonalne. Podczas wysyłki formularz jest blokowany, a sukces pokazuje numer
zgłoszenia i resetuje formularz. Błąd pozostawia wpisane dane.

Drafty używają klucza `pcmaker:service-draft:v2`. Odczyt v1 zachowuje opis, sprzęt
i priorytet (`critical` → `URGENT`); użytkownik musi uzupełnić tytuł i wybrać usługę.
Po zapisie v2 stary klucz jest usuwany.

Nie ma jeszcze idempotencji między żądaniami. Przycisk jest blokowany w trakcie
wysyłki, ale ponowienie żądania po utracie odpowiedzi może utworzyć drugie zgłoszenie.

## Weryfikacja

```powershell
npm run typecheck
npm run build
```

Kontrole zachowania API można wykonywać doraźnie, bez utrzymywania plików testowych
w repozytorium. Przy sprawdzaniu zapisu używaj konta i typu usługi przeznaczonych
do weryfikacji; poprawne żądanie tworzy rzeczywisty rekord zgłoszenia.
