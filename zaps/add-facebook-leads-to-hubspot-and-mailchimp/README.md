# Add Facebook leads to HubSpot and Mailchimp

Each new Facebook lead form submission creates or updates a HubSpot contact and adds or updates a Mailchimp subscriber, so CRM and email marketing stay in sync without manual copy-paste.

**Apps:** Facebook Lead Ads, HubSpot, Mailchimp

## Install

Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/add-facebook-leads-to-hubspot-and-mailchimp

## Files

| File                 | Role                                                                    |
| -------------------- | ----------------------------------------------------------------------- |
| `workflow.ts`        | Trigger input validation, HubSpot upsert, Mailchimp subscribe           |
| `config.ts`          | Mailchimp audience ID, HubSpot lead status, Mailchimp tags and defaults |
| `lib/lead-fields.ts` | Maps Facebook lead payload keys to email, name and phone                |
| `triggers/lead.ts`   | Facebook Page and optional form for the trigger                         |
| `connections/`       | Account aliases for Facebook Lead Ads, HubSpot and Mailchimp            |
| `SKILL.md`           | Build and test steps for an installing agent                            |
