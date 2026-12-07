# Data Connect — stan zabezpieczeń i dalsza integracja

> Aktualizacja: zgłoszenia są tworzone przez chroniony endpoint Next.js i Firebase
> Admin SDK, z identyfikatorem użytkownika w sesji JWT. Migracja na `auth.uid`
> opisana poniżej pozostaje alternatywą dla bezpośredniego dostępu z przeglądarki,
> nie warunkiem obecnego API. Logowanie używa `GetUserByEmail` i sprawdza hash hasła.
> Aktualny kontrakt: [API zgłoszeń](service-tickets-api.md).

## Co zostało zmienione

- `ListComponents` ma prawidłową składnię: selekcja `components { ... }` jest
  domknięta i zwraca katalog w stabilnej kolejności alfabetycznej. Parametr
  `type` pozostał opcjonalny, więc dotychczasowy kontrakt SDK nie zmienia się.
- Publiczna rejestracja nie przyjmuje już `role`. Nowe konto zawsze otrzymuje
  `CLIENT`, zatem klient nie może utworzyć konta `ADMIN` przez bezpośrednie
  wywołanie Data Connect.
- Operacje ujawniające zgłoszenia, hash hasła albo pozwalające wskazać
  właściciela/autora przez UUID mają `@auth(level: NO_ACCESS)`. Nie są dostępne
  dla SDK klienta; mogą wykonywać je wyłącznie zaufane procesy serwerowe.
- Publiczne pozostały tylko dane, które aplikacja może bezpiecznie pokazać bez
  logowania: katalog komponentów, jego szczegóły, typy usług i konfiguracje
  oznaczone jako publiczne.

`NO_ACCESS` jest celowe, a nie jest błędem wdrożenia. Uniemożliwia wyciek i
nie daje pozornego bezpieczeństwa opartego wyłącznie na UUID przekazanym przez
przeglądarkę.

## Dlaczego nie zamieniono od razu `clientId` / `userId` na `auth.uid`

Aktualne `User.id` oraz wszystkie klucze obce do użytkownika mają typ `UUID`
(`dataconnect/schema/schema.gql`). Firebase Authentication przekazuje przez
`auth.uid` tekstowy identyfikator użytkownika. Bez migracji modelu takie
podstawienie jest niezgodne typowo, a nawet gdyby zostało obejściowo rzutowane,
nie wiązałoby istniejących kont z tożsamością Firebase.

## Miejsca, które trzeba zmienić przed włączeniem zapisu i odczytu użytkownika

1. `dataconnect/schema/schema.gql` — wybierz jeden model tożsamości:
   - rekomendowany: zmień `User.id` i relacje do użytkownika na tekstowy UID
     Firebase (oraz wykonaj migrację danych), albo
   - zachowaj UUID: dodaj tabelę mapującą `firebaseUid` (unikalny) na `User`
     i wykonuj kontrolę właściciela przez tę mapę.

2. `dataconnect/connector/mutations.gql` — po migracji usuń argumenty
   `clientId`, `authorId` i `userId` z operacji dostępnych użytkownikowi i
   wpisuj właściciela wyrażeniem `<pole>_expr: "auth.uid"`. Zmień wtedy
   `NO_ACCESS` na `@auth(level: USER)` oraz dodaj filtry/`@check` porównujące
   właściciela z `auth.uid`. `isInternal` musi ustawiać wyłącznie operacja
   technika/administratora.

3. `dataconnect/connector/queries.gql` — dla zgłoszeń użyj filtru właściciela
   (lub kontroli roli dla technika), nigdy `$id` albo `$userId` przekazanego z
   przeglądarki jako jedynej ochrony. Query użytkownika po e-mailu nie powinno
   zwracać pola `password`; bieżący endpoint logowania w ogóle go nie używa.

4. `POST /api/v1/auth/register` tworzy nieaktywne konto CLIENT przez Firebase
   Admin SDK. `CreateUser` ma `@auth(level: NO_ACCESS)`, więc tworzenie kont
   przez publiczny SDK blokuje konektor Data Connect. Nadawanie ról
   administracyjnych wymaga osobnej, serwerowej operacji.

5. `src/components/Configurator.tsx`, `src/lib/drafts.ts` oraz
   `src/components/ServiceDesk.tsx` — to są jedyne aktualne miejsca zapisu
   konfiguracji i zgłoszenia; świadomie używają `localStorage`. Po ukończeniu
   punktów 1–4 podłącz tu chronione endpointy aplikacji, a lokalny draft zostaw
   jedynie jako wersję roboczą/offline cache.

6. `src/app/api/v1/integrations/route.ts` — obecny endpoint uczciwie sygnalizuje
   etap „nie skonfigurowano”, ale nie wykonuje testu połączenia. Gdy powstanie
   serwerowy klient Data Connect, wykonaj tam krótki, uwierzytelniony health
   check z timeoutem i zwracaj jego rzeczywisty wynik; nie używaj klientowego
   SDK ani danych uwierzytelniających w przeglądarce.

Po zmianie operacji uruchom ponownie generator SDK:

```powershell
firebase dataconnect:sdk:generate --service pcmaker-service --location europe-central2
```

Następnie sprawdź aplikację poleceniami `npm run typecheck` i `npm run build`.

## A1 — blokada wydania w SCRUM-26

Dopuść publiczne wdrożenie po potwierdzeniu trzech warunków na środowisku testowym.

1. Aktualny konektor `pcmaker-service/default` ma dla `CreateUser` regułę `NO_ACCESS`.
   Wywołanie tej operacji przez niezalogowany publiczny SDK kończy się odmową uprawnień.
2. `POST /api/v1/auth/register` zwraca `201` dla testowego adresu. W Data Connect
   zapisuje konto `CLIENT` z `isActive: false`, a logowanie przed aktywacją zwraca `403`.
3. Link z wiadomości aktywacyjnej przekierowuje do logowania z `activation=success`.
   Po aktywacji konto loguje się i otrzymuje sesję klienta.

Do wyniku odbioru SCRUM-26 dołącz identyfikator projektu, datę wdrożenia konektora,
commit aplikacji i wyniki powyższych kontroli.

### Wynik weryfikacji na Firebase

7 grudnia 2026 o 14:57 (Europe/Warsaw) wdrożono zmianę `CreateUser` w projekcie
`pcmaker-b0b0a`, usłudze `pcmaker-service`, regionie `europe-central2`
i konektorze `default`. Aktualizacja objęła tę operację we wdrożonym źródle.
Porównanie po wdrożeniu potwierdziło ten sam schemat i konektor zgłoszeń.

- Rejestracja zwróciła `201`. Firebase zapisał nieaktywne konto `CLIENT`
  z hasłem zabezpieczonym przez bcrypt. Logowanie przed aktywacją zwróciło `403`.
- Aplikacja dostarczyła wiadomość do lokalnego testowego SMTP. Link zwrócił
  `303` z `activation=success`, a kolejne logowanie wydało sesję.
- Niezalogowany SDK wykonał publiczny odczyt `ListServiceTypes`, a `CreateUser`
  zwróciło `403 PERMISSION_DENIED` z powodu reguły `@auth`.
- Po teście usunięto utworzone konto.

## Wdrożenie prywatnych zapisanych zestawów

`PcConfiguration.savedSnapshot` jest opcjonalnym polem `Any`, przechowywanym
przez Data Connect jako JSONB. Nowe wpisy mają `isPublic: false` i zapisują
pełny szkic zestawu, w tym własne części i ceny nieznane. Operacje biblioteki
są `NO_ACCESS` i wywołuje je wyłącznie serwer aplikacji po sprawdzeniu sesji
oraz własności wpisu. Pole jest nullable, więc istniejące konfiguracje
pozostają czytelne.

Przed włączeniem nowych endpointów sprawdź migrację i wdroż schemat wraz z
konektorem dla skonfigurowanego projektu oraz usługi:

```powershell
firebase --project pcmaker-b0b0a dataconnect:sql:diff --service pcmaker-service --location europe-central2
firebase --project pcmaker-b0b0a deploy --only dataconnect:pcmaker-service
firebase dataconnect:sdk:generate --service pcmaker-service --location europe-central2
```

Przed zatwierdzeniem migracji sprawdź, że dodaje nullable `saved_snapshot`
bez usuwania ani przebudowywania istniejących danych. Wdróż ten schemat i
konektor przed aplikacją korzystającą z nowych operacji. Wdrożenie wykonuj bez
flagi `--force`.
