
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
      </head>

      <body style="margin:0; padding:40px 16px; background-color:#101112; font-family:Arial, Helvetica, sans-serif; color:#f4f4f5;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
                style="max-width:560px; background-color:#191a1c; border:1px solid #303236; border-radius:12px; overflow:hidden;">

                <tr>
                  <td style="padding:28px 36px; border-bottom:1px solid #303236;">
                    <span style="display:inline-block; padding:8px 10px; background-color:#dc2626; border-radius:6px; color:#ffffff; font-size:15px; font-weight:bold; letter-spacing:1px;">
                      PC
                    </span>
                    <span style="margin-left:8px; color:#f4f4f5; font-size:21px; font-weight:bold;">
                      PC<span style="color:#dc2626;">maker</span>
                    </span>
                  </td>
                </tr>

                ${content}

                <tr>
                  <td style="padding:22px 36px; border-top:1px solid #303236;">
                    <p style="margin:0 0 6px; color:#71717a; font-size:10px; font-weight:bold; letter-spacing:1.5px;">
                      PCMAKER · KONFIGURATOR I SERWIS SPRZĘTU
                    </p>
                    <p style="margin:0; color:#71717a; font-size:10px;">
                      Ta wiadomość została wygenerowana automatycznie. Prosimy na nią nie odpowiadać.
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
        <td align="center" style="background-color:#dc2626; border-radius:6px;">
          <a href="${escapeHtml(url)}"
            style="display:inline-block; padding:15px 25px; color:#ffffff; font-size:14px; font-weight:bold; text-decoration:none;">
            ${label} &nbsp; →
          </a>
        </td>
      </tr>
    </table>
  `;
}


// AKTYWACJA KONTA - HTML

export function getActivationEmailHtml(
  firstName: string,
  code: string
): string {
  return emailLayout(`
    <tr>
      <td style="padding:40px 36px 20px;">
        <p style="margin:0 0 14px; color:#dc2626; font-size:11px; font-weight:bold; letter-spacing:2px;">
          PCMAKER / AKTYWACJA KONTA
        </p>

        <h1 style="margin:0 0 20px; color:#ffffff; font-size:30px; line-height:1.2;">
          Twój warsztat.<br />
          <span style="color:#dc2626; font-style:italic;">Czeka.</span>
        </h1>

        <p style="margin:0 0 14px; color:#d1d5db; font-size:15px; line-height:1.7;">
          Cześć ${escapeHtml(firstName)},
        </p>

        <p style="margin:0 0 26px; color:#a1a1aa; font-size:14px; line-height:1.8;">
          Dziękujemy za utworzenie konta w PCmaker.
          Aby zakończyć rejestrację, wpisz poniższy kod
          aktywacyjny na stronie logowania.
        </p>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td align="center" style="padding:22px; background-color:#101112; border:1px solid #dc2626; border-radius:8px;">
              <span style="color:#ffffff; font-size:36px; font-weight:bold; letter-spacing:10px;">
                ${escapeHtml(code)}
              </span>
            </td>
          </tr>
        </table>

        <p style="margin:28px 0 8px; color:#71717a; font-size:12px; line-height:1.7;">
          Kod aktywacyjny jest ważny przez 24 godziny.
        </p>

        <p style="margin:20px 0 0; color:#52525b; font-size:11px; line-height:1.6;">
          Jeśli nie zakładałeś konta w PCmaker, zignoruj tę wiadomość.
        </p>
      </td>
    </tr>
  `);
}

// AKTYWACJA KONTA - TEXT

export function getActivationEmailText(
  firstName: string,
  code: string
): string {
  return `PCMAKER
Twój warsztat. Czeka.

Cześć ${firstName},

Dziękujemy za utworzenie konta w PCmaker.

Aby zakończyć rejestrację, wpisz poniższy kod aktywacyjny na stronie logowania:

${code}

Kod aktywacyjny jest ważny przez 24 godziny.

Jeśli nie zakładałeś konta w PCmaker, zignoruj tę wiadomość.

PCMAKER
KONFIGURATOR I SERWIS SPRZĘTU

Ta wiadomość została wygenerowana automatycznie. Prosimy na nią nie odpowiadać.`;
}


// RESETOWANIE HASŁA - HTML

export function getPasswordResetEmailHtml(resetUrl: string): string {
  return emailLayout(`
    <tr>
      <td style="padding:40px 36px 20px;">
        <p style="margin:0 0 14px; color:#dc2626; font-size:11px; font-weight:bold; letter-spacing:2px;">
          PCMAKER / RESETOWANIE HASŁA
        </p>

        <h1 style="margin:0 0 20px; color:#ffffff; font-size:30px; line-height:1.2;">
          Twój warsztat.<br />
          <span style="color:#dc2626; font-style:italic;">Czeka.</span>
        </h1>

        <p style="margin:0 0 14px; color:#d1d5db; font-size:15px; line-height:1.7;">
          Otrzymaliśmy prośbę o zmianę hasła do Twojego konta PCmaker.
        </p>

        <p style="margin:0 0 26px; color:#a1a1aa; font-size:14px; line-height:1.8;">
          Kliknij poniższy przycisk, aby ustawić nowe hasło.
          Jeśli nie wysyłałeś takiej prośby, zignoruj tę wiadomość.
        </p>

        ${emailButton(resetUrl, "Ustaw nowe hasło")}

        <p style="margin:28px 0 8px; color:#71717a; font-size:12px; line-height:1.7;">
          Link do zmiany hasła jest ważny przez 1 godzinę.
        </p>
      </td>
    </tr>
  `);
}

// RESETOWANIE HASŁA - TEXT

export function getPasswordResetEmailText(resetUrl: string): string {
  return `PCMAKER
Twój warsztat. Czeka.

Otrzymaliśmy prośbę o zmianę hasła do Twojego konta PCmaker.

Aby ustawić nowe hasło, skorzystaj z poniższego linku:

${resetUrl}

Link do zmiany hasła jest ważny przez 1 godzinę.

Jeśli nie wysyłałeś takiej prośby, zignoruj tę wiadomość.

PCMAKER
KONFIGURATOR I SERWIS SPRZĘTU

Ta wiadomość została wygenerowana automatycznie. Prosimy na nią nie odpowiadać.`;
}
