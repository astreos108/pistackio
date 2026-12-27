# OpenFactory picker

The model picker under Pi Roam's message box lists your OpenFactory presets and models. The one you choose gets your
message, through OpenFactory, on your own Codex, Claude or Antigravity sign-in. It uses no API keys and never chooses a
model for you.

![The picker open, with presets first and then the models of each account](docs/picker.png)

## Read this first

- **The agents can change files.** They work in the chat's folder with their own tools, and can edit files there without
  asking you.
- **It uses your plans.** Every message counts toward the limits of the account you choose.
- **It is unofficial.** It isn't made or endorsed by OpenAI, Anthropic, Google, Earendil or AgentlyLabs.
- **Mind each company's terms.** See [Accounts and terms](#accounts-and-terms) before you use a plan you can't afford
  to lose.
- **An OpenFactory update can break it.** OpenFactory has no published interface for this, so the plugin uses its
  internal chat code. It was made for 1.17.0 and refuses versions before 1.17 and from 2.0.

## Set it up

1. Install [OpenFactory](https://www.npmjs.com/package/@agentlylabs/openfactory) 1.17 and set up its accounts with
   `openfactory accounts`.
2. Install this plugin (see [Pistackio](https://github.com/astreos108/pistackio)).
3. Open a chat and choose a model under the message box.

If the plugin doesn't find OpenFactory, set `OPENFACTORY_PACKAGE` to the folder of its npm package before Pi Roam starts.

To bring Pi Roam's own picker back, run `pi-roam plugin off pistackio.openfactory`.

## How it works

- **Presets come first**, then every model by name. A preset without a model isn't listed. A new preset shows up within
  ten minutes, or at once with Refresh in Settings.
- **Each chat is also an OpenFactory chat**, kept in `~/.openfactory/chats`. You can change models in the middle, and the
  next one is told what was said.
- **When Claude needs your OK for a command**, the answer lists it. Reply `allow` to let it do exactly that.
- **A failed answer isn't sent again by itself**, so your plan isn't used twice. If Pi Roam restarts in the middle of an
  answer, that answer stops and Pi Roam asks again.

## Limits

- Pi Roam's tools, its instructions and pictures don't reach the agents.
- It works for chats on the computer that runs Pi Roam, not on other machines.
- Codex's Astra models are left out, so a costly model is never one press away. To offer them, take `astra|` out of
  `HELD_BACK` in `choices.ts` and run `pi-roam apply`.
- Only Google's Gemini models are offered from Antigravity. Claude is offered through its own account.
- Antigravity skips every command that needs an OK, and `allow` can't change that here. You can allow commands in
  `~/.gemini/antigravity-cli/settings.json`, under `permissions.allow`.
- The token count and the $0.00 under the message box mean nothing for these chats.
- "Show Pi Roam's own models" at the foot of the picker adds those to the list. A new chat starts on Pi Roam's default
  model until you choose.
- It was made on Pi Roam 1.12.0 for macOS and Linux. It hasn't been tried on Windows.

## Accounts and terms

OpenFactory starts each company's own unchanged command, and that command signs in itself. This plugin never reads,
copies or passes on a sign-in. These are notes from 27 December 2026, not legal advice, and terms change:

- **Claude:** [Anthropic's rules](https://code.claude.com/docs/en/legal-and-compliance) let you sign in to the
  unmodified Claude Code with your own subscription. They don't let other developers route requests through your plan on
  your behalf. Anthropic can enforce this without notice.
- **Antigravity:** [Google's terms](https://antigravity.google/terms), section 6, allow its unmodified command line tool
  to be used from other software. They forbid using its sign-in elsewhere, using it as a raw model for another agent, and
  sharing a plan. Some people have still reported suspended access, so use it at your own risk. With "Use AI Credits" on,
  it spends credits once your plan's limit is used up.
- **Codex:** check [OpenAI's page on Codex with a ChatGPT plan](https://help.openai.com/en/articles/11369540). It
  doesn't say whether starting Codex from another app is allowed.

To leave an agent out, take it out of `AGENTS_OFFERED` in `choices.ts` and run `pi-roam apply`.

## Where to change things

| What | File |
| --- | --- |
| Which agents and models are offered or left out | `choices.ts` |
| How the picker looks | `picker.tsx`, `picker.module.css` |
| Texts | `messages.ts` |
| What is sent and how a chat goes on | `conversation.ts` |
| How an answer is shown | `answer.ts` |
| Talking to OpenFactory | `bridge.ts`, `openfactory.ts` |

The tests run the real OpenFactory with stand-ins for the agents (`test/fake`), so they use no account.
