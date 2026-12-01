# PCMaker

## Aktualizacja: API zgłoszeń serwisowych

Strona `/serwis` umożliwia wysłanie zgłoszenia do Data Connect i przeglądanie własnych
zgłoszeń po zalogowaniu na konto z bazy. Dostępne są `GET /api/v1/service-types` oraz
chronione `GET /api/v1/service-tickets`, `GET /api/v1/service-tickets/[id]`
i `POST /api/v1/service-tickets`. Kliknięcie tytułu na liście otwiera pełne szczegóły
własnego zgłoszenia pod `/serwis/[id]`.
Pracownik ma dodatkowy widok `/serwis/praca`: kolejkę nowych zgłoszeń, akcję
„Przyjmij zgłoszenie” i listę „Moje zadania”. W szczegółach przypisanego zadania
może zmieniać status i wycenę; klient widzi przypisanego pracownika i historię zmian.
Listy mają filtry statusu i wyszukiwanie po numerze. Klient może anulować własne nowe zgłoszenie.
Administrator ma widok `/admin/zgloszenia` ze wszystkimi zgłoszeniami i przydzielaniem/przekazywaniem pracy.
W środowisku zdalnym lista wymaga wdrożenia aktualnego konektora Data Connect.
Lokalnie można użyć emulatora opisanego poniżej, bez wdrażania do Firebase.
Po aktualizacji zaloguj się ponownie, aby sesja
zawierała identyfikator użytkownika. W bazie musi istnieć aktywny typ usługi.

Kontrakt, konfiguracja i ograniczenia: [API zgłoszeń](docs/service-tickets-api.md).
Poniższy opis pierwszego przyrostu jest historyczny w zakresie
logowania i formularza serwisowego; instrukcje uruchomienia pozostają aktualne.

PCMaker łączy konfigurator komputerów z przygotowaniem zgłoszenia serwisowego. Pierwszy przyrost jest frontendowym szkieletem Next.js: można ręcznie opisać podzespoły, sprawdzić podstawowe zależności socket/DDR oraz zapisać wersję roboczą lokalnie w przeglądarce. Formularz serwisowy działa tak samo i nie udaje wysłanego zgłoszenia.

Źródła ofert sklepów, logowanie i baza danych nie są jeszcze podłączone. Aplikacja celowo nie pokazuje przykładowych cen ani fikcyjnych sklepów. Stan integracji jest dostępny pod `GET /api/v1/integrations`, a `GET /api/v1/offers` zwraca `503 source_not_configured` do czasu uzyskania prawdziwego dostępu do API. Kontrakty opisano w [docs/api-contract.md](docs/api-contract.md).

## Uruchomienie

### Testowanie panelu ze wspólną bazą Firebase

Na komputerze testera użyj Node.js 24 i wykonaj `npm ci`. Przygotuj własny `.env.local` według `.env.example`: ustaw identyfikatory projektu na `pcmaker-b0b0a`, konfigurację aplikacji Web Firebase, własny losowy `SESSION_SECRET` (minimum 32 znaki) i ścieżkę do własnych poświadczeń serwerowych z dostępem do Data Connect. Zostaw zmienne emulatora nieustawione. Uruchom `npm run dev` i otwórz <http://localhost:3000>. W tym wariancie zgłoszenia trafiają do wspólnej bazy.

Zaloguj się aktywnym kontem z bazy. W projekcie współdzielonym nowe konto wymaga aktywacji. Do sprawdzenia kolejki i nadzoru potrzebne są aktywne konta z odpowiednimi rolami. Klient korzysta z `/serwis`, serwisant z `/serwis/praca`, a administrator z `/admin/zgloszenia`. Do testu wybierz usługę **Diagnostyka testowa** (0 zł). Konta demonstracyjne opisane niżej istnieją tylko w emulatorze. Tester nie wdraża konektora.

### Opcjonalna lokalna baza — emulator Data Connect

Po `npm install` uruchom w pierwszym terminalu:

```bash
npm run emulator
```

Poczekaj na komunikat gotowości. W drugim terminalu wykonaj:

```bash
npm run seed:local
npm run dev:local
```

Aplikacja: **<http://127.0.0.1:3001/serwis>**. Emulator: `127.0.0.1:9499`.
Ten wariant nie wymaga Dockera, logowania do Firebase, pliku `.env.local` ani klucza
konta usługi. Pierwszy start pobiera binarkę emulatora i wymaga internetu.
Skrypty wymuszają lokalny projekt `demo-pcmaker` i połączenie z emulatorem dla obu SDK.
Istniejący `.env.local` pozostaje bez zmian; jego ustawienia bazy i sesji są nadpisywane
wyłącznie w procesach uruchamianych tymi poleceniami.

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
Sprawdzenia można wykonywać ręcznie na `/serwis` lub doraźnie przez API, bez plików testów.

### Uruchomienie z bazą zdalną

> **Wybierz tylko jedną opcję: Docker ALBO uruchomienie ręczne.**
> Wykonaj wyłącznie instrukcję z wybranej sekcji.

Komendy wykonaj w katalogu projektu. W obu wariantach aplikacja działa pod **<http://localhost:3000>**.

### 🐳 Opcja: Docker

Uruchom Docker Desktop i wykonaj:

```bash
docker compose up -d --build
```

Później: **Docker Desktop → Containers → pcmaker → ▶ Start / ■ Stop**. Po zmianach w kodzie powtórz komendę powyżej.

### Lokalne poświadczenia Firebase Admin SDK

Logowanie korzysta po stronie serwera z Firebase Admin SDK. Każdy członek
zespołu powinien pobrać własny klucz konta usługi Firebase i zapisać go lokalnie
jako `secrets/firebase-admin.json`. Katalog i pliki JSON w nim są ignorowane
przez Git oraz wykluczone z obrazu Dockera. Podczas uruchomienia Docker Compose
montuje plik wyłącznie jako sekret wewnątrz kontenera.

Do uruchomienia bez Dockera ustaw w `.env.local`:

```env
GOOGLE_APPLICATION_CREDENTIALS="./secrets/firebase-admin.json"
FIREBASE_PROJECT_ID="pcmaker-b0b0a"
```

---

**ALBO**

### 💻 Opcja: uruchomienie ręczne

Wymagany **Node.js 20.9+**.

```bash
npm install
npm run dev
```

## Wymagana aktualizacja bezpieczeństwa Next.js

Projekt korzysta z **Next.js 16.4.6**. Po pobraniu zmian z gałęzi wykonaj
`npm install`, aby lokalne zależności były zgodne z `package-lock.json`, a
następnie uruchom `npm run typecheck` i `npm run build`.

Nie cofaj wersji Next.js w `package.json` ani nie pomijaj aktualizacji
lockfile'a. Gdy Next.js wyświetli komunikat o aktualizacji bezpieczeństwa,
zaktualizuj projekt razem z lockfile'em i sprawdź build przed wysłaniem zmian.

```bash
npx next upgrade
npm install
npm run typecheck
npm run build
```

## Struktura pierwszego przyrostu

```text
src/app/                 routing, shell i endpointy API
src/components/          interfejs konfiguratora i serwisu
src/lib/drafts.ts        wersjonowane, walidowane drafty localStorage
src/lib/compatibility.ts czyste reguły socket i typu pamięci
src/types/api.ts         wspólne typy kontraktów HTTP
docs/api-contract.md     kontrakt dla przyszłego backendu ofert
```

Draft ma wersję w kluczu `pcmaker:configuration-draft:v1` albo `pcmaker:service-draft:v1`. Odczyt odrzuca uszkodzony, niezgodny lub nadmiernie duży kształt danych, a zapis lokalny jest sygnalizowany użytkownikowi. Nie jest to jeszcze zapis serwerowy.

## Granice odpowiedzialności

Ten przyrost nie instaluje SDK Firebase, nie modyfikuje modelu bazy, nie dodaje logowania i nie tworzy endpointów mutujących. Te granice pozostają do uzgodnienia z osobami odpowiedzialnymi za bazę, uwierzytelnianie, testy i deployment.
