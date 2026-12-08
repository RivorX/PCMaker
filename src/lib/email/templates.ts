
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function emailLayout(content: string): string {
  return `
    <!DOCTYPE html>
    <html lang="pl">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>PCMaker</title>
      </head>

      <body style="margin:0; padding:40px 16px; background-color:#f4f6fb; font-family:Arial, Helvetica, sans-serif; color:#152b45;">

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center">

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
                style="max-width:560px; background-color:#ffffff; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden;">

                <!-- HEADER -->

                <tr>
                  <td style="padding:25px 36px; background-color:#152b45;">

                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td valign="middle">
                          <span style="display:inline-block; width:34px; height:34px; line-height:34px; background-color:#25b6ae; border-radius:9px; color:#ffffff; font-size:17px; font-weight:bold; text-align:center;">
                            P
                          </span>
                        </td>

                        <td valign="middle" style="padding-left:10px;">
                          <span style="color:#ffffff; font-size:21px; font-weight:bold; letter-spacing:-0.5px;">
                            PC<span style="color:#25b6ae;">maker</span>
                          </span>
                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>

                <!-- CONTENT -->

                ${content}

                <!-- FOOTER -->

                <tr>
                  <td style="padding:23px 36px; background-color:#f8fafc; border-top:1px solid #e8edf3;">

                    <p style="margin:0 0 7px; color:#152b45; font-size:10px; font-weight:bold; letter-spacing:1.4px;">
                      PCMAKER · KONFIGURATOR I SERWIS SPRZĘTU
                    </p>

                    <p style="margin:0; color:#8492a3; font-size:11px; line-height:1.6;">
                      Ta wiadomość została wygenerowana automatycznie.
                      Prosimy na nią nie odpowiadać.
                    </p>

                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `;
}

function emailButton(url: string, label: string): string {
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td align="center" style="background-color:#25b6ae; border-radius:7px;">

          <a href="${escapeHtml(url)}"
            style="display:inline-block; padding:15px 25px; color:#ffffff; font-size:14px; font-weight:bold; text-decoration:none;">
            ${escapeHtml(label)} &nbsp; →
          </a>

        </td>
      </tr>
    </table>
  `;
}


// =====================================================
// AKTYWACJA KONTA - HTML
// =====================================================

export function getActivationEmailHtml(
  firstName: string,
  code: string
): string {
  return emailLayout(`
    <tr>
      <td style="padding:38px 36px 36px;">

        <p style="margin:0 0 13px; color:#168e89; font-size:11px; font-weight:bold; letter-spacing:1.8px;">
          PCMAKER / AKTYWACJA KONTA
        </p>

        <h1 style="margin:0 0 18px; color:#152b45; font-size:30px; line-height:1.2; letter-spacing:-0.7px;">
          Twój warsztat.<br />
          <span style="color:#25b6ae;">Czeka.</span>
        </h1>

        <p style="margin:0 0 13px; color:#334155; font-size:15px; line-height:1.7;">
          Cześć ${escapeHtml(firstName)},
        </p>

        <p style="margin:0 0 25px; color:#64748b; font-size:14px; line-height:1.8;">
          Dziękujemy za utworzenie konta w PCMaker.
          Aby zakończyć rejestrację, wpisz poniższy kod
          aktywacyjny na stronie logowania.
        </p>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center" style="padding:24px 18px; background-color:#effaf9; border:1px solid #bce9e5; border-radius:9px;">

              <p style="margin:0 0 10px; color:#168e89; font-size:10px; font-weight:bold; letter-spacing:1.5px;">
                TWÓJ KOD AKTYWACYJNY
              </p>

              <span style="color:#152b45; font-size:36px; font-weight:bold; letter-spacing:10px; font-variant-numeric:tabular-nums;">
                ${escapeHtml(code)}
              </span>

            </td>
          </tr>
        </table>

        <p style="margin:24px 0 8px; color:#64748b; font-size:12px; line-height:1.7;">
          Kod aktywacyjny jest ważny przez <strong style="color:#152b45;">24 godziny</strong>.
        </p>

        <p style="margin:20px 0 0; padding-top:17px; border-top:1px solid #e8edf3; color:#8492a3; font-size:11px; line-height:1.7;">
          Jeśli nie zakładałeś konta w PCMaker, zignoruj tę wiadomość.
        </p>

      </td>
    </tr>
  `);
}


// =====================================================
// AKTYWACJA KONTA - TEXT
// =====================================================

export function getActivationEmailText(
  firstName: string,
  code: string
): string {
  return `PCMAKER

Twój warsztat. Czeka.

Cześć ${firstName},

Dziękujemy za utworzenie konta w PCMaker.

Aby zakończyć rejestrację, wpisz poniższy kod aktywacyjny na stronie logowania:

${code}

Kod aktywacyjny jest ważny przez 24 godziny.

Jeśli nie zakładałeś konta w PCMaker, zignoruj tę wiadomość.

PCMAKER
KONFIGURATOR I SERWIS SPRZĘTU

Ta wiadomość została wygenerowana automatycznie. Prosimy na nią nie odpowiadać.`;
}


// =====================================================
// RESETOWANIE HASŁA - HTML
// =====================================================

export function getPasswordResetEmailHtml(resetUrl: string): string {
  return emailLayout(`
    <tr>
      <td style="padding:38px 36px 36px;">

        <p style="margin:0 0 13px; color:#168e89; font-size:11px; font-weight:bold; letter-spacing:1.8px;">
          PCMAKER / RESETOWANIE HASŁA
        </p>

        <h1 style="margin:0 0 18px; color:#152b45; font-size:30px; line-height:1.2; letter-spacing:-0.7px;">
          Zmień swoje<br />
          <span style="color:#25b6ae;">hasło.</span>
        </h1>

        <p style="margin:0 0 13px; color:#334155; font-size:15px; line-height:1.7;">
          Otrzymaliśmy prośbę o zmianę hasła do Twojego konta PCMaker.
        </p>

        <p style="margin:0 0 26px; color:#64748b; font-size:14px; line-height:1.8;">
          Kliknij poniższy przycisk, aby ustawić nowe hasło.
          Jeśli nie wysyłałeś takiej prośby, zignoruj tę wiadomość.
        </p>

        ${emailButton(resetUrl, "Ustaw nowe hasło")}

        <p style="margin:25px 0 8px; color:#64748b; font-size:12px; line-height:1.7;">
          Link do zmiany hasła jest ważny przez
          <strong style="color:#152b45;">1 godzinę</strong>.
        </p>

        <p style="margin:20px 0 0; padding-top:17px; border-top:1px solid #e8edf3; color:#8492a3; font-size:11px; line-height:1.7;">
          Jeśli nie wysyłałeś takiej prośby, nie musisz podejmować żadnych działań.
        </p>

      </td>
    </tr>
  `);
}


// =====================================================
// RESETOWANIE HASŁA - TEXT
// =====================================================

export function getPasswordResetEmailText(resetUrl: string): string {
  return `PCMAKER

Zmień swoje hasło.

Otrzymaliśmy prośbę o zmianę hasła do Twojego konta PCMaker.

Aby ustawić nowe hasło, skorzystaj z poniższego linku:

${resetUrl}

Link do zmiany hasła jest ważny przez 1 godzinę.

Jeśli nie wysyłałeś takiej prośby, zignoruj tę wiadomość.

PCMAKER
KONFIGURATOR I SERWIS SPRZĘTU

Ta wiadomość została wygenerowana automatycznie. Prosimy na nią nie odpowiadać.`;
}
