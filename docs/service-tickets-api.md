# Zgłoszenia serwisowe i obsługa pracownika

Formularz `/serwis` korzysta z endpointów Next.js i serwerowego Firebase Admin SDK.
Operacja `CreateServiceTicket` pozostaje chroniona przez `@auth(level: NO_ACCESS)`.
Strona `/serwis` pokazuje własne zgłoszenia oraz formularz tworzenia. Kliknięcie
zgłoszenia otwiera szczegóły pod `/serwis/[id]`. Pracownik korzysta z kolejki
i „Moich zadań” pod `/serwis/praca`.

## Wymagania uruchomienia

Do lokalnych testów użyj `npm run emulator`, `npm run seed:local` i `npm run dev:local`
zgodnie z [README](../README.md). Ten wariant automatycznie konfiguruje sesję,
lokalną bazę i dane przykładowe. Poniższe wymagania dotyczą środowiska zdalnego.

- `SESSION_SECRET` (co najmniej 32 znaki) i poświadczenia Firebase Admin zgodnie z README.
- Współdzielony konektor `default` z działającymi operacjami `GetUserByEmail` i
  `ListServiceTypes` oraz aktualny konektor `service-tickets`, zgodny z operacjami
  w `dataconnect/service-tickets`. Pełny odbiór wymaga także operacji listowania
  zgłoszeń i pracowników dla administratora, przypisania, anulowania i wyceny.
- Aktywne konto w tabeli `users` oraz przynajmniej jeden aktywny rekord `service_types`.
  API nie tworzy przykładowych usług automatycznie; przy pustej tabeli formularz pokazuje brak usług.
- Ponowne logowanie po aktualizacji: nowe sesje zawierają `User.id` w podpisanym polu JWT `sub`.
  Starsze sesje nadal działają w aplikacji, ale nie pozwalają tworzyć zgłoszeń.

Operacje zgłoszeń korzystają z konektora `service-tickets`. Logowanie, rejestracja i katalog usług pozostają na współdzielonym konektorze `default`. Przy różnych wersjach innych modułów CLI może zgłosić niezgodność. Sprawdź zakres zmian przed wdrożeniem, nie wymuszaj wdrożenia całej usługi. SDK w repozytorium
zostało wygenerowane ponownie. Dotychczasowy schemat bazy wystarcza do ponawiania
wysyłki. Przed opublikowaniem aplikacji wdróż aktualny konektor `service-tickets`,
który zawiera `GetCreatedServiceTicket` wymagane przez formularz (polecenie
wykonuje zdalne wdrożenie):

```powershell
npx firebase deploy --only dataconnect:pcmaker-service:service-tickets --project pcmaker-b0b0a
```

Administrator logujący się przez `ADMIN_USERNAME` / `ADMIN_PASSWORD` pozostaje
kontem administracyjnym bez powiązania z rekordem `User`. Taka sesja nie może
utworzyć zgłoszenia. Konto z bazy, niezależnie od roli, tworzy zgłoszenie dla siebie.
To samo ograniczenie dotyczy listy: klient, technik i administrator z bazy widzą
tutaj tylko własne zgłoszenia. Kolejka pracy jest dostępna przez osobny endpoint
`/api/v1/staff/service-tickets`. Każda operacja ponownie odczytuje aktywność i rolę
konta z bazy; rola zapisana w JWT nie nadaje uprawnień pracownika.

## GET /api/v1/service-tickets

Wymaga cookie `pcmaker_session` oraz aktywnego konta powiązanego z UUID w sesji.
Właściciel pochodzi wyłącznie z sesji i sprawdzenia konta po stronie serwera.

- `page`: liczba całkowita od 1 do 10000, domyślnie 1.
- `limit`: liczba całkowita od 1 do 50, domyślnie 10.
- Opcjonalne filtry `status` i `number` opisano niżej. Inne parametry (w tym `clientId`) i powtórzone parametry są odrzucane kodem `400`.

```json
{
  "data": [
    {
      "id": "33333333333343338333333333333333",
      "ticketNumber": "SRV-3A119AFB92A29CDF65B47D12",
      "title": "Komputer nie uruchamia się",
      "deviceName": "Komputer biurowy",
      "priority": "URGENT",
      "status": "NEW",
      "createdAt": "2026-11-25T10:00:00Z",
      "serviceType": { "name": "Diagnostyka" }
    }
  ],
  "pagination": { "page": 1, "limit": 10, "hasMore": false }
}
```

Filtrowanie właściciela i paginacja odbywają się w bazie. Kolejność: `createdAt DESC`,
następnie `id DESC` dla jednoznacznego porządku przy identycznych datach. Pobierany
jest jeden dodatkowy rekord do wyznaczenia `hasMore`, bez liczenia całej tabeli.
Paginacja używa offsetu: równoczesne dodanie zgłoszenia może przesunąć granice stron.

API dodatkowo sprawdza właściciela każdego zwróconego rekordu. Brak lub niezgodność
`clientId` (np. przy starszym konektorze) powoduje `503`, bez zwracania listy.
Odpowiedź nie zawiera właściciela, pełnego opisu, numeru seryjnego ani kosztów.
Pusta lista jest prawidłową odpowiedzią `200`; błędy sesji i bazy mają kody
`401`, `403`, `503`, zgodnie z kontraktem tworzenia zgłoszeń. Odpowiedzi mają `Cache-Control: no-store`.

Widok listy pokazuje numer, tytuł, usługę, sprzęt, status, priorytet i datę utworzenia.
Obsługuje ładowanie, pustą listę, błąd i ponowienie odczytu oraz przyciski stron.
Po utworzeniu zgłoszenia automatycznie wraca do pierwszej strony i odświeża dane.

## GET /api/v1/service-tickets/[id]

Chroniony odczyt pojedynczego zgłoszenia przez istniejącą operację
`GetServiceTicketById` (`NO_ACCESS`). Wspólna funkcja `requireServiceUser` sprawdza
sesję i aktywność konta dla tworzenia, listy i szczegółów. Endpoint sprawdza
`clientId` z bazy przed zwróceniem danych klientowi. Technik ma dodatkowo dostęp do zgłoszeń z własnym `technicianId`. Administrator
może odczytać wszystkie zgłoszenia. Samo posiadanie roli
pracownika nie daje dostępu do szczegółów zadań innych pracowników ani wolnych
zgłoszeń przed przyjęciem.

`id` przyjmuje 32 znaki hex lub standardowy UUID z myślnikami, bez rozróżniania
wielkości liter. Jest normalizowane tak samo jak `serviceTypeId` przy tworzeniu.

Odpowiedź `200` zawiera `data` z polami: `id`, `ticketNumber`, `title`, `description`,
`deviceName`, `deviceSerialNumber`, `priority`, `status`, `serviceType: { name }`,
`estimatedCost`, `finalCost`, `createdAt`, `updatedAt`, `completedAt`,
`technician: { firstName, lastName } | null`, `history`, `historyHasMore`.
Historia zawiera maksymalnie 50 ostatnich zmian (od najnowszych): `id`, `oldStatus`,
`newStatus`, `comment`, `changedAt`, `changedBy: { firstName, lastName }`.
`historyHasMore` sygnalizuje starsze wpisy; ich stronicowanie nie jest jeszcze dostępne.
Na poziomie odpowiedzi jest też `workflow: { canManage, allowedStatuses, canCancel, canAssign, canEditCosts, isAdmin }`,
wyznaczane po stronie serwera na podstawie aktualnej roli i przypisania.
Opcjonalne wartości mogą być `null`. API nie udostępnia identyfikatorów właściciela
i pracownika, adresów e-mail, haseł ani komentarzy wewnętrznych.

| Kod HTTP | Znaczenie |
| --- | --- |
| `400` | Nieprawidłowy format identyfikatora |
| `401` | Brak poprawnej sesji |
| `403` | Sesja bez konta w bazie lub konto nieaktywne/niedostępne |
| `404` | Zgłoszenie nie istnieje albo użytkownik nie jest właścicielem, przypisanym pracownikiem ani administratorem |
| `503` | Błąd odczytu z Data Connect |

Dla cudzego i nieistniejącego zgłoszenia treść błędu jest identyczna:
`ticket_not_found` / „Nie znaleziono zgłoszenia.” Brak pola właściciela
(np. przy starym konektorze) blokuje dostęp klienta. Wszystkie odpowiedzi mają
`Cache-Control: no-store`.

Widok szczegółów jest dostępny z tytułu na liście i z potwierdzenia utworzenia.
Pokazuje pełny opis z zachowaniem podziału na linie, dane sprzętu, status, priorytet,
usługę, koszty w PLN i daty. Nieustalony koszt jest opisany jako „Nie ustalono”,
a rzeczywiste zero jest wyświetlane jako kwota. Widok obsługuje ładowanie,
błędy, ponowienie odczytu po błędzie sieci/serwera, link do logowania i powrót do listy.
Przypisany pracownik widzi formularz zmiany statusu, a klient nazwisko pracownika
i historię wraz z komentarzami do zmian.

## Kolejka pracownika i Moje zadania

`GET /api/v1/staff/service-tickets?view=available|assigned&page=1&limit=10`
wymaga aktywnego konta `TECHNICIAN` lub `ADMIN` w bazie. Domyślny widok:
`available`. Limity stron i format odpowiedzi są takie same jak na liście klienta.

- `available`: wyłącznie `NEW` z pustym `technicianId`, od najstarszych (`createdAt`, `id`).
- `assigned`: zadania przypisane zalogowanemu pracownikowi (domyślnie aktywne),
  od ostatnio aktualizowanych (`updatedAt DESC`, `id DESC`).
- Przeglądarka nie może podawać `technicianId`; poza `view`, `page`, `limit`, `status`, `number` dodatkowe i powtórzone parametry dają `400`.
- `401` oznacza brak sesji, `403` brak aktywnego konta pracownika, `503` błąd bazy.

## POST /api/v1/service-tickets/[id]/claim

Przyjmuje pusty obiekt `{}` z `Content-Type: application/json`.
Przypisuje pracownika z sesji i ustawia `ACCEPTED` oraz `updatedAt`.
Jedna transakcja zawiera warunkowe `UPDATE` (`id`, `NEW`, brak technika),
kontrolę liczby zmienionych rekordów (`@check`) oraz wpis historii `NEW → ACCEPTED`.
Wygrywa tylko jedno równoczesne przyjęcie; przegrana operacja nie dopisuje historii.

Odpowiedź `200`: `{ "data": { "id": "...", "status": "ACCEPTED" } }`.
Ponowne przyjęcie, brak zgłoszenia lub brak dostępności daje `409 ticket_conflict`.
Pola takie jak `technicianId` lub `status` w body są odrzucane (`400`).

## PATCH /api/v1/service-tickets/[id]/status

Przykład body:

```json
{
  "status": "WAITING_FOR_PARTS",
  "expectedStatus": "IN_PROGRESS",
  "comment": "Oczekujemy na dostawę zasilacza."
}
```

`status` i `expectedStatus` są wymagane; `comment` jest opcjonalnym tekstem do
1000 znaków, widocznym również dla klienta. Inne pola są odrzucane (`400`).
Zmieniać status może wyłącznie aktywny pracownik przypisany do zadania.
Administrator zmienia status na tych samych zasadach; może wcześniej zmienić przypisanie osobną operacją.

| Aktualny status | Dozwolone nowe statusy |
| --- | --- |
| `NEW` | Osobne operacje przyjęcia/przypisania lub anulowania przez właściciela |
| `ACCEPTED` | `IN_PROGRESS`, `CANCELLED` |
| `IN_PROGRESS` | `WAITING_FOR_PARTS`, `COMPLETED`, `CANCELLED` |
| `WAITING_FOR_PARTS` | `IN_PROGRESS`, `CANCELLED` |
| `COMPLETED`, `CANCELLED` | Brak — zgłoszenie jest zamknięte |

Serwer sprawdza przejście, a transakcja dodatkowo porównuje przypisanie i poprzedni
status w samym `UPDATE`. Zmiana danych w międzyczasie daje `409`; niedozwolone
przejście daje `400`, a cudze lub nieistniejące zadanie `404`.
Wpis historii i aktualizacja statusu zapisują się razem. `updatedAt` i `changedAt`
pochodzą z czasu transakcji; `completedAt` jest ustawiane przy `COMPLETED`.
Anulowanie nie ustawia daty zakończenia naprawy.

Odpowiedź `200`: `{ "data": { "id": "...", "status": "WAITING_FOR_PARTS" } }`.
Wszystkie operacje pracownika mają `Cache-Control: no-store`. Zapisy odrzucają
żądania cross-site i niezgodny nagłówek `Origin` (`403`), błędny JSON (`400`)
oraz inny typ treści (`415`). Przy błędzie bazy lub niepewnym wyniku (`503`)
należy odświeżyć zadania/szczegóły przed ponowieniem.

Przejęcie i zmiana statusu nie są ogólną edycją zgłoszenia: nie zmieniają kosztów,
danych klienta, priorytetu ani przypisania na inne konto. Powtórne otwieranie,
osobna rozmowa w komentarzach i załączniki pozostają do dodania.

## Filtrowanie list

Listy klienta, pracownika i administratora przyjmują dodatkowo:

- `status`: domyślnie `active` (NEW, ACCEPTED, IN_PROGRESS, WAITING_FOR_PARTS), `closed` (COMPLETED, CANCELLED), `all` lub pojedyncza wartość enum, np. `IN_PROGRESS`.
- `number`: fragment numeru, do 30 liter ASCII, cyfr i myślników; białe znaki na krańcach są usuwane, litery normalizowane do wielkich. Pusta wartość wyłącza wyszukiwanie.

Filtrowanie odbywa się w bazie przed paginacją. Kolejka `available` zawsze ogranicza wyniki do nieprzypisanych NEW, niezależnie od filtra. Nieznane, powtórzone i nieprawidłowe parametry zwracają 400. UI domyślnie pokazuje aktywne zgłoszenia, zmiana filtrów wraca na stronę 1.

## Nadzór administratora

`GET /api/v1/admin/service-tickets` zwraca zgłoszenia wszystkich klientów (te same filtry, paginacja i pola podsumowania oraz `technician: { firstName, lastName } | null`). Widok: `/admin/zgloszenia`.

`GET /api/v1/admin/service-staff?page=1&limit=50` zwraca aktywnych TECHNICIAN i ADMIN: `id, firstName, lastName, email`, z paginacją. Tylko administrator ma dostęp do tego katalogu. Nie zawiera haseł. UI umożliwia przechodzenie między stronami pracowników.

Oba endpointy sprawdzają aktualną rolę ADMIN i aktywność konta w bazie (401/403), nie tylko rolę z JWT. Admin bez konta w bazie nie uzyskuje dostępu.

## PATCH /api/v1/service-tickets/[id]/assignment

Tylko aktywny administrator. Wymagane body: `{ "technicianId": "UUID", "expectedUpdatedAt": null }`; zamiast null należy przekazać dokładne `updatedAt` ostatnio odczytanych szczegółów, jeśli istnieje.

Przypisuje aktywnego TECHNICIAN lub ADMIN. NEW przechodzi do ACCEPTED; pozostałe aktywne statusy zostają zachowane. Zamkniętych zgłoszeń nie można przekazywać (403). Nie można wskazać klienta/nieaktywnego konta ani ponownie przypisać tej samej osoby (400). Nie ma operacji usuwania przypisania.

Po przekazaniu poprzedni pracownik traci dostęp do obsługi, a nowy widzi zgłoszenie w Moich zadaniach. Administrator nadal ma podgląd. Zapis i historia z nazwiskami poprzedniego/nowego pracownika są transakcyjne. Przy przekazaniu bez zmiany statusu historia ma takie same oldStatus i newStatus.

## POST /api/v1/service-tickets/[id]/cancel

Wymaga `{}`. Tylko właściciel zgłoszenia NEW bez przypisanego pracownika może anulować zgłoszenie. Identyfikator właściciela pochodzi z sesji. Zapisuje CANCELLED i historię z autorem; completedAt pozostaje puste. Wyścig z przyjęciem/przypisaniem rozstrzyga warunkowy UPDATE: jedna operacja wygrywa, druga dostaje 409, bez dodatkowego wpisu historii. Anulowanie nie usuwa zgłoszenia. UI wymaga potwierdzenia anulowania.

## PATCH /api/v1/service-tickets/[id]/costs

Przypisany pracownik lub administrator. Wymagane wszystkie pola:

`{ "estimatedCost": 120.50, "finalCost": null, "expectedUpdatedAt": "wartość z GET" }`

Kwoty w PLN: liczby JSON od 0 do 99999999.99, maksymalnie dwa miejsca po przecinku; null oznacza koszt nieustalony, 0 usługę bezpłatną. Wyceny anulowanego zgłoszenia nie można zmieniać (403). Dopuszczona jest korekta wyceny zakończonej naprawy. Zapis obu kosztów i historia wartości przed/po są transakcyjne, bez zmiany statusu. Właściciel widzi koszty i wpis historii, lecz nie może ich edytować. Brak zmian daje 400.

Nowe operacje zapisu zwracają 200 z `{ "data": { "id": "..." } }`. Dodatkowe pola są odrzucane. Dla kosztów i przypisania `expectedUpdatedAt` jest obowiązkowe (string z GET lub null); porównanie w API oraz warunkowy UPDATE zabezpieczają przed nadpisaniem zmiany równoczesnej. Konflikt daje 409 i wymaga odświeżenia szczegółów. Odczyty i zapisy używają no-store, tej samej kontroli sesji, Origin i JSON co pozostałe operacje. Historia jest wspólna dla statusów, przypisań i wycen i pokazuje 50 najnowszych wpisów.

## GET /api/v1/service-types

Publiczny odczyt aktywnych usług z operacji `ListServiceTypes`.

```json
{
  "data": [
    {
      "id": "22222222222242228222222222222222",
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
| `serviceTypeId` | Wymagany UUID aktywnej usługi: 32 znaki hex lub standardowy zapis z myślnikami |
| `title` | Wymagany tekst, maks. 200 znaków |
| `description` | Wymagany tekst, maks. 2000 znaków |
| `deviceName` | Opcjonalny tekst, maks. 200 znaków |
| `deviceSerialNumber` | Opcjonalny tekst, maks. 100 znaków |
| `priority` | `LOW`, `NORMAL`, `HIGH`, `URGENT`; domyślnie `NORMAL` |

Teksty są przycinane z białych znaków na początku i końcu; wymagane pola nie mogą
być puste. Dodatkowe pola, np. `clientId`, `status`, `ticketNumber`, są odrzucane.
Data Connect zwraca UUID jako 32 małe znaki szesnastkowe bez myślników;
`serviceTypeId` jest normalizowane do tego formatu przed sprawdzeniem aktywnej usługi.
Serwer ponownie sprawdza aktywność konta oraz zgodność jego UUID z podpisaną sesją.
Właściciel pochodzi wyłącznie z tej weryfikacji. Status początkowy `NEW` i data
utworzenia są ustawiane przez domyślne wartości modelu bazy.

Numer ma format `SRV-` z 24 znakami szesnastkowymi. Bez nagłówka `Idempotency-Key`
serwer losuje numer dla każdego żądania. Dla żądania z nagłówkiem serwer wylicza
numer z identyfikatora konta i klucza. Ograniczenie unikalności w bazie gwarantuje
jeden zapis, także przy równoczesnych żądaniach z tym samym kluczem.

Odpowiedź `201 Created`:

```json
{
  "data": {
    "id": "33333333333343338333333333333333",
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
| `409` | Ten sam `Idempotency-Key` jest już przypisany do innych danych zgłoszenia tego konta |
| `415` | Inny format niż JSON |
| `503` | Nie udało się potwierdzić operacji w Data Connect |

Błędy mają `error`, `message` i opcjonalne `fields` z komunikatami dla pól formularza.
API nie zwraca hasha hasła ani innych danych odczytanych podczas weryfikacji konta.

Opcjonalny nagłówek `Idempotency-Key` przyjmuje UUID w takim samym formacie jak
`serviceTypeId`. Pierwszy zapis z takim kluczem zwraca `201`. Ponowienie na tym
samym koncie i z tymi samymi danymi po walidacji zwraca `200` z tym samym `id`,
numerem i początkowym statusem `NEW`. Bieżący status udostępnia endpoint szczegółów.
Jeśli dane się różnią, API zwraca `409 idempotency_conflict`. Nieprawidłowy klucz
zwraca `400 invalid_idempotency_key`. Po `503` zachowaj klucz i dane do ponowienia.

## Formularz i drafty

Typ usługi jest wybierany z bazy, a nie z dawnej listy kategorii. Priorytet
„Krytyczny” odpowiada `URGENT`. Tytuł, typ usługi i opis są wymagane; dane urządzenia
są opcjonalne. Podczas wysyłki formularz jest blokowany, a sukces pokazuje numer
zgłoszenia i resetuje formularz. Błąd pozostawia wpisane dane.

Drafty używają klucza `pcmaker:service-draft:v2`. Odczyt v1 zachowuje opis, sprzęt
i priorytet (`critical` → `URGENT`); użytkownik musi uzupełnić tytuł i wybrać usługę.
Po zapisie v2 stary klucz jest usuwany.

Formularz zapisuje klucz razem z wersją roboczą przed wysyłką. Ponowienie z tymi
samymi danymi korzysta z tego klucza, również po wczytaniu zapisanej wersji.
Edycja pól rozpoczyna nową próbę z nowym kluczem, a potwierdzony zapis czyści
formularz i klucz.

## Odbiór SCRUM-20 i SCRUM-47

Test lokalny sprawdza cykl zgłoszenia, ponawianie wysyłki i zakres widoczności przez HTTP, używając
osobnych sesji właściciela, drugiego klienta, technika i administratora. Uruchom
`npm run emulator`, `npm run seed:local` i `npm run dev:local` zgodnie z README,
a następnie wykonaj:

```powershell
npm run check:service-tickets
```

Skrypt korzysta z `127.0.0.1:3001` i kont `@pcmaker.local` z seeda. Każde
uruchomienie tworzy dwa zgłoszenia z fikcyjnymi danymi i wypisuje ich numery.

Do odbioru na wspólnej bazie uruchom aplikację według [README](../README.md#testowanie-panelu-ze-wspólną-bazą-firebase).
Potrzebujesz dwóch aktywnych kont klientów, technika i konta `ADMIN` z tabeli
`users`. Do przekazania użyj drugiego pracownika serwisu lub tego administratora.
Otwórz osobny profil przeglądarki dla każdego konta i używaj usługi **Diagnostyka
testowa** oraz fikcyjnych danych.

| Rola i czynność | Kryterium odbioru |
| --- | --- |
| Klient wysyła zgłoszenie z `/serwis` | Otrzymuje numer i widzi własne zgłoszenie `NEW` na liście oraz jego szczegóły. Drugi klient nie widzi tego zgłoszenia na liście i otrzymuje `404` dla jego szczegółów. |
| Technik otwiera kolejkę `/serwis/praca` | Widzi podsumowanie nowego zgłoszenia. API kolejki nie zwraca opisu, numeru seryjnego, kosztów ani identyfikatora klienta. Szczegóły są dostępne po przyjęciu zgłoszenia. |
| Technik przyjmuje zgłoszenie i zapisuje status oraz wycenę | Zgłoszenie znika z kolejki i trafia do „Moich zadań” ze statusem `ACCEPTED`. Technik zmienia status na `IN_PROGRESS` i ustawia koszt szacunkowy. Klient widzi status, koszt i wpisy historii, a edycja kosztów z jego konta zwraca `403`. |
| Administrator otwiera `/admin/zgloszenia` i przydziela drugie zgłoszenie w stanie `NEW` | Widzi oba zgłoszenia i listę aktywnych pracowników. Drugie zgłoszenie przechodzi do `ACCEPTED` i trafia do wybranego pracownika. Klient i technik nie mają dostępu do listy administracyjnej. |
| Administrator przekazuje pierwsze zgłoszenie | Zgłoszenie zachowuje status i wycenę. Znika z „Moich zadań” poprzedniego technika, a jego odczyt szczegółów zwraca `404`. Nowy pracownik widzi zgłoszenie w swoich zadaniach, a właściciel widzi przekazanie w historii. |

Zapisz w SCRUM-20 i SCRUM-47 commit aplikacji, datę, numery testowych zgłoszeń
i wynik każdego kryterium na wspólnej bazie. Wynik skryptu potwierdza działanie
w emulatorze. Odbiór wspólnej bazy wymaga osobnego przejścia powyższych kroków.

### Wynik odbioru na wspólnym Firebase

8 grudnia 2026 r. na `pcmaker-b0b0a` przetestowano lokalną kompilację
aplikacji z aktualnym konektorem `pcmaker-service/service-tickets`.
Równoczesna wysyłka z tym samym kluczem zwróciła jeden numer i jeden
identyfikator zgłoszenia. Zmienione dane z tym samym kluczem zwróciły `409`.
Test potwierdził też widoczność danych dla klienta, przyjęcie, status i
wycenę dla technika oraz przydzielenie i przekazanie przez administratora.
Po teście usunięto dwa zgłoszenia, ich historię i cztery konta testowe.

## Weryfikacja kompilacji

```powershell
npm run typecheck
npm run build
```
