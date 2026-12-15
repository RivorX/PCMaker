# PCMaker

PCMaker łączy konfigurator komputerów z katalogiem podzespołów i przygotowaniem zgłoszenia serwisowego. Zalogowany użytkownik może zapisać prywatny zestaw w bibliotece Firebase. Bieżący zestaw gościa jest tymczasowo zachowywany w przeglądarce, aby można go było odzyskać po zalogowaniu. Formularz serwisowy zachowuje szkic w przeglądarce i po wysłaniu zapisuje zgłoszenie w Firebase Data Connect. Wdrożenie nowego schematu i konektora opisano w [instrukcji Data Connect](docs/dataconnect-security-handoff.md#wdrożenie-prywatnych-zapisanych-zestawów).

## Uruchomienie lokalne

Wymagany jest Node.js 24 lub nowszy. Przy pierwszym uruchomieniu skopiuj `.env.example` do `.env.local`, uzupełnij potrzebne wartości i uruchom aplikację. Istniejący `.env.local` pozostaw bez zmian.

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm ci
npm run dev
```

Aplikacja działa pod <http://localhost:3000>.

## Zgłoszenia serwisowe

Po uruchomieniu przez `npm run dev` klient korzysta z `/serwis`, technik z `/serwis/praca`, a administrator z `/admin/zgloszenia`. Wspólne konta i scenariusz sprawdzenia zgłoszenia opisuje [instrukcja dla testerów](docs/konta-testowe.txt). Szczegóły endpointów i uprawnień zawiera [dokumentacja API](docs/service-tickets-api.md).

### Test z emulatorem

Logowanie również w tym trybie wymaga skonfigurowania Upstash Redis w `.env.local` zgodnie z `.env.example`.

Opcjonalnie można uruchomić bazę lokalną przez `npm run emulator`. Po jej uruchomieniu w drugim terminalu wykonaj `npm run seed:local`, a następnie `npm run dev:local`. Panel działa wtedy pod <http://127.0.0.1:3001/serwis>.

Wszystkie konta przykładowe mają hasło **`Pcmaker123!`**:

| Login | Rola | Dane początkowe |
| --- | --- | --- |
| `klient@pcmaker.local` | Klient | 12 zgłoszeń (dwie strony przy filtrze Wszystkie statusy) |
| `drugi@pcmaker.local` | Klient | 3 inne zgłoszenia |
| `technik@pcmaker.local` | Technik | Pusta lista własnych zgłoszeń |
| `admin@pcmaker.local` | Administrator | Pusta lista własnych zgłoszeń |

Seed dodaje też trzy aktywne usługi. Można go uruchamiać ponownie: odświeża konta
i usługi przykładowe, a zgłoszenia dodaje tylko wtedy, gdy jeszcze nie istnieją.
Zachowuje przyjęte zadania, ich statusy i historię oraz pozostałe lokalne dane.

Do sprawdzenia pracy serwisu zaloguj się jako `technik@pcmaker.local` i otwórz
**Praca serwisu → Do przyjęcia** (`/serwis/praca`). Przyjmij zgłoszenie, a następnie
w jego szczegółach wybierz „W realizacji” i zapisz status. Możesz oznaczyć oczekiwanie
na części, wrócić do pracy i zakończyć zgłoszenie lub je anulować. Zakładka
„Moje zadania” domyślnie pokazuje aktywne zadania; zakończone są pod filtrem Zamknięte. Przykładowe zgłoszenia `LOCAL-0001`,
`LOCAL-0007` i `LOCAL-0013` początkowo są nowe i dostępne do przyjęcia; kolejne można
utworzyć z konta klienta. `admin@pcmaker.local` może przyjmować i obsługiwać zadania
na tych samych zasadach. W **Nadzór zgłoszeń** może też otwierać wszystkie szczegóły,
przypisywać/przekazywać aktywne zadania oraz edytować koszty. Wycena jest widoczna dla klienta,
a każda jej zmiana i przekazanie pracownika trafiają do historii.

Dane bazy są zapisywane w `.firebase/data-connect`, cache emulatora w
`.firebase/emulator-cache`, a lokalny sekret sesji w `.firebase/local-session-secret`.
Cały `.firebase` jest pomijany przez Git i Docker. Zatrzymuj procesy przez `Ctrl+C`;
kolejny start korzysta z tej samej bazy. Do wyzerowania danych po zatrzymaniu emulatora
usuń tylko katalog `.firebase/data-connect`, uruchom emulator i ponów seed.

Porty `9499`, `55432` (baza), `4440` (hub), `4540` (logi) i `3001` muszą być wolne.
W razie konfliktu zatrzymaj wcześniejszy emulator lub serwer korzystający z tych portów.
Next.js używa osobnego katalogu `.next-local`. `dev:local` uruchamia Webpack,
aby uniknąć zaobserwowanej lokalnie pętli przeładowań Turbopacka.
Zmiany schematu i operacji Data Connect
są ładowane lokalnie przez emulator; wdrożenie do chmury nie jest potrzebne.
Po uruchomieniu emulatora, seeda i aplikacji wykonaj `npm run check:service-tickets`,
aby sprawdzić przepływ zgłoszeń i widoczność danych dla poszczególnych ról.
Sprawdzenia można wykonywać ręcznie na `/serwis` lub doraźnie przez API, bez plików testów.

## Style interfejsu

Wspólne kolory interfejsu i zasady ich stosowania opisuje [katalog stylów PCMaker](docs/style-guide.md).

## Docker

Uruchom Docker Desktop i wykonaj:

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
docker compose up -d --build
```

Przy budowaniu Compose sprawdza aktualny obraz bazowy `node:24-alpine`.
Biblioteki npm są instalowane przez `npm ci` według wersji z `package-lock.json`.
Dependabot sprawdza je co tydzień i otwiera pull requesty z aktualizacjami.

Compose używa `.env.local` jako sekretu BuildKit przy budowaniu, a `./secrets/firebase-admin.json` montuje jako sekret runtime. Plik service account musi być przygotowany lokalnie do operacji administracyjnych i logowania. Nie dodawaj go do repozytorium.

## Konfiguracja katalogu

Katalog używa źródła `sample`, `file` albo `firebase`. Domyślnie aplikacja pokazuje niewielki zbiór przykładowy. Dla Firebase ustaw w `.env.local`:

```env
CATALOG_SOURCE="firebase"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="pcmaker-b0b0a"
NEXT_PUBLIC_FIREBASE_API_KEY="..."
FIREBASE_DATACONNECT_LOCATION="europe-central2"
FIREBASE_DATACONNECT_SERVICE="pcmaker-service"
FIREBASE_DATACONNECT_CONNECTOR="default"
```

Odczyt katalogu Data Connect jest tylko do odczytu. Szczegóły źródeł danych, importu i ofert znajdują się w [docs/catalog.md](docs/catalog.md), [docs/catalog-sources.md](docs/catalog-sources.md) oraz kontrakcie [docs/api-contract.md](docs/api-contract.md).

Operacje serwerowe wymagają dodatkowych ustawień, takich jak `SESSION_SECRET`, `FIREBASE_PROJECT_ID` i `GOOGLE_APPLICATION_CREDENTIALS`. Przykładowe wartości i pozostałe zmienne opisuje [.env.example](.env.example). `SERPAPI_API_KEY` jest opcjonalny. Bez niego wyszukiwanie ofert zwraca `503 source_not_configured`.

## API

- `GET /api/v1/components` wyszukuje części według frazy, kategorii i producenta z paginacją.
- `GET /api/v1/components/:id` zwraca szczegóły komponentu.
- `GET /api/v1/components/categories` zwraca dostępne kategorie i producentów.
- `GET /api/v1/components/:id/offers` dopasowuje oferty tylko dla obsługiwanych procesorów.
- `GET /api/v1/offers?action=search&keyword=...` wykonuje jawne wyszukiwanie ofert.
- `GET /api/v1/integrations` zwraca stan konfiguracji integracji.

Logowanie i rejestracja korzystają z Firebase Admin i sesyjnego cookie JWT. Panel administracyjny jest podstawowy i nie zawiera pełnego workflow CRUD.

## Import katalogu

Istniejący katalog Firebase nie wymaga lokalnego importu. Skrypty służą do przygotowania lub administracyjnego dodania danych. Pełny przepływ opisuje [docs/catalog.md](docs/catalog.md).

```powershell
npm run import:userbenchmark-batch
npm run prepare:firebase-catalog -- .\.local\catalog\userbenchmark.components.json
npm run import:firebase-admin -- --limit 1
```

## Sprawdzenia

```powershell
npm run test:catalog
npm run typecheck
```

Build produkcyjny można sprawdzić poleceniem `npm run build`. Build Docker wymaga Docker Desktop i lokalnego `.env.local`.
