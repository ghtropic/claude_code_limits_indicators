# plan-limits — лимиты плана над полем ввода

Мод для Claude Code. В Claude Desktop (вкладка Code) и в терминале над полем ввода
показывает одной строкой, сколько потрачено из лимитов плана:

![Строка лимитов над полем ввода в Claude Desktop](docs/screenshot.png)

- оранжевым — 5-часовой лимит и время его сброса (сегодня — `16:35`, в другой день — `пт 12:00`);
- синим — недельный лимит;
- серая ⟳ слева — обновить цифры. В Claude Desktop она берёт свежие лимиты аккаунта
  у приложения, с учётом трат в других сессиях и в claude.ai.

Без нажатия строка обновляется сама после каждого ответа модели.

## Установка

```
/plugin install plan-limits --marketplace ghtropic/CCD_limits_indicators
```

или в терминале:

```bash
claude plugin marketplace add ghtropic/CCD_limits_indicators
claude plugin install plan-limits@ccd-limits-indicators
```

Строка появится в новых сессиях; в открытых — после `/reload-plugins`.

## Что стоит знать

- Свежие лимиты по ⟳ есть только в Claude Desktop. В терминале цифры — из последнего ответа модели.
- Отступ справа и подъём над полем — константы `RIGHT_INSET` и `LIFT` в `hooks/register.tsx`.
- Лимиты из приложения узнаются по английским подписям («5-hour limit», «Weekly · all models»).

## Лицензия

MIT — см. [LICENSE](LICENSE).
