# Claude Code plan-limits: Claude plan limits above the input box

A mod for Claude Code. In Claude Code Desktop (the Code tab) and in the terminal it shows,
in one line above the input box, how much of your plan limits you have used:

<img src="docs/screenshot.png" width="751" alt="The limits line above the input box in Claude Code Desktop" />

<img src="https://github.com/user-attachments/assets/7e107495-cb63-4d39-918c-a4d92a7fa5c3" width="751" alt="The limits line in Claude Code Desktop, another example" />

- orange: the 5-hour limit and when it resets (`16:35` today, `Fri 12:00` on another day);
- blue: the weekly limit;
- the gray ⟳ on the left (Claude Code Desktop only) refreshes the figures: it fetches fresh account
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

- In the terminal there is no ⟳: the figures come from the last model response.
- After Claude Code Desktop restarts, sessions in the sidebar show no line until you send a message.
  The app starts a session's Claude Code process only then, and the mod runs inside that process.
  The line appears as soon as the message is sent, before the model replies.
- The right inset and the lift above the box are the `RIGHT_INSET` and `LIFT` constants in `hooks/register.tsx`.
- Limits from the app are recognized by its English labels ("5-hour limit", "Weekly · all models").

## License

MIT, see [LICENSE](LICENSE).
