# Claude code plan-limits: Claude plan limits above the input box

A mod for Claude Code. In Claude Code Desktop (the Code tab) and in the terminal it shows,
in one line above the input box, how much of your plan limits you have used:

![The limits line above the input box in Claude Desktop](docs/screenshot.png)
<img width="751" height="138" alt="image" src="https://github.com/user-attachments/assets/061cd501-efc4-4d07-bf48-4591ac09359f" />



- orange: the 5-hour limit and when it resets (`16:35` today, `Fri 12:00` on another day);
- blue: the weekly limit;
- the gray ⟳ on the left refreshes the figures. In Claude Desktop it fetches fresh account
  limits from the app, including usage in other sessions and on claude.ai.

Without a click, the line updates by itself after every model response.

## Install

```
/plugin install plan-limits --marketplace ghtropic/claude_code_limits_indicators
```

or in a terminal:

```bash
claude plugin marketplace add ghtropic/claude_code_limits_indicators
claude plugin install plan-limits@claude-code-limits-indicators
```

The line appears in new sessions; in open ones, after `/reload-plugins`.

## Good to know

- Fresh limits on ⟳ come only from Claude Desktop. In the terminal the figures are from the last model response.
- The right inset and the lift above the box are the `RIGHT_INSET` and `LIFT` constants in `hooks/register.tsx`.
- Limits from the app are recognized by its English labels ("5-hour limit", "Weekly · all models").

## License

MIT, see [LICENSE](LICENSE).
