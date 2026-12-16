# Post ready, labelled GitLab merge requests to Slack

When GitLab sends a merge request webhook and the merge request is open, not a draft, and carries every label your team requires, Zapier posts it to your reviews Slack channel within seconds. If that merge request link already appeared in the channel recently, the run skips it so authors who post by hand do not get a duplicate.

**Apps:** Webhooks by Zapier, GitLab, Slack

**Based on:** a build by Sangeeta Jadoonanan

## Install

Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/post-ready-labelled-gitlab-merge-requests-to-slack

The agent follows `SKILL.md`: it asks which Slack channel is your review queue and which GitLab labels must all be present, then builds, tests and turns on the Zap in your account.

## Files

| File                    | Purpose                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| `workflow.ts`           | Parses the GitLab webhook, re-reads the merge request, checks channel history, posts to Slack |
| `config.ts`             | Slack channel, required labels, and bot appearance                                            |
| `lib/gitlab-webhook.ts` | Pure helpers for GitLab webhook payloads and post text                                        |
| `connections/`          | Slack and GitLab account aliases                                                              |
| `triggers/hook.ts`      | Webhooks by Zapier catch hook for GitLab merge request events                                 |
| `SKILL.md`              | Build steps for an installing agent                                                           |
