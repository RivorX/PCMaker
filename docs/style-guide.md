# Katalog stylów PCMaker

Wspólna paleta interfejsu jest zdefiniowana w [theme.css](../src/app/theme.css) i ładowana w głównym layoucie. Zmiennych można używać w globalnym CSS, modułach CSS i atrybutach kolorów ikon SVG.

| Zastosowanie | Zmienne |
| --- | --- |
| Tło strony, karty i pola | `--paper`, `--card`, `--surface-soft` |
| Tło zaznaczeń i obramowania | `--surface-strong`, `--line`, `--line-strong` |
| Tekst na jasnym tle | `--ink`, `--ink-secondary`, `--ink-soft`, `--muted` |
| Ciemne panele i tekst na nich | `--navy`, `--navy-deep`, `--navy-raised`, `--ink-inverse`, `--ink-inverse-soft`, `--ink-inverse-muted` |
| Główna akcja i linki | `--teal-dark`, `--teal-hover`, `--card` jako tekst na przycisku |
| Akcent marki i potwierdzenia | `--teal`, `--teal-light`, `--teal-pale`, `--teal-dark` |
| Ostrzeżenia i wysoki priorytet | `--amber`, `--amber-pale`, `--amber-text` |
| Błędy i krytyczny priorytet | `--red`, `--red-pale`, `--red-text` |
| Własny podzespół w konfiguratorze | `--violet`, `--violet-pale`, `--violet-text` |

Przy dodawaniu widoku dobierz zmienne według ich roli. Dla cieni, poświaty i nakładek użyj istniejącego koloru z przezroczystością, np. `color-mix(in srgb, var(--teal) 12%, transparent)`. Komunikaty o błędach, ostrzeżenia i statusy powinny mieć również etykietę lub ikonę.

Paleta dotyczy interfejsu WWW. Szablony e-mail, grafiki rastrowe i materiały modeli 3D mają własne kolory.
