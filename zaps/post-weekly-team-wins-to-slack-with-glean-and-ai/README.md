# Post weekly team wins to Slack with Glean and AI

Every Friday, AI searches Glean for your teammates' wins from the past week, writes an excited kudos recap with links, and posts it in your team's Slack channel.

**Apps:** Glean, Slack, AI by Zapier, Schedule by Zapier

Based on a Zap built by Jane Zhang.

## Install

Tell your agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/post-weekly-team-wins-to-slack-with-glean-and-ai

The agent follows `SKILL.md`: it asks for your team channel and teammate names, then builds, tests and turns on the Zap in your account.

## Files

| File                     | Role                                               |
| ------------------------ | -------------------------------------------------- |
| `workflow.ts`            | Glean search, AI recap, Slack post                 |
| `config.ts`              | Channel, team names, keywords and recap prompt     |
| `lib/glean-hits.ts`      | Builds the Glean query and trims hits to this week |
| `triggers/every-week.ts` | Friday 9:00 AM Eastern schedule                    |
| `connections/`           | Glean, Slack and AI accounts                       |
| `SKILL.md`               | Agent build instructions                           |

## Make it yours

- **Point it at your whole org** by widening `WIN_KEYWORDS` or dropping the name filter and searching a team tag your company uses in docs.
- **Post as a bot** with a fixed display name by changing the Slack step to send as a bot instead of the connected user.
- **Add a second search** for a project codename or launch theme when wins cluster under one keyword.
