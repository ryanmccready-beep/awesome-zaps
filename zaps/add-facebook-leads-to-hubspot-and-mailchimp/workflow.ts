import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  HUBSPOT_LEAD_STATUS,
  HUBSPOT_LIFECYCLE_STAGE,
  MAILCHIMP_LIST_ID,
  MAILCHIMP_MEMBER_STATUS,
  MAILCHIMP_TAGS,
  MAILCHIMP_UPDATE_EXISTING,
} from "./config.ts";
import { leadEmail, leadNames, leadPhone } from "./lib/lead-fields.ts";

const sdk = createZapierSdk();

const InputSchema = z
  .object({
    id: z.string(),
    created_time: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    EMAIL: z.string().nullable().optional(),
    full_name: z.string().nullable().optional(),
    FULL_NAME: z.string().nullable().optional(),
    first_name: z.string().nullable().optional(),
    FIRST_NAME: z.string().nullable().optional(),
    last_name: z.string().nullable().optional(),
    LAST_NAME: z.string().nullable().optional(),
    phone_number: z.string().nullable().optional(),
    PHONE_NUMBER: z.string().nullable().optional(),
  })
  .loose();

function mailchimpTags(raw: string): string[] | undefined {
  if (raw.startsWith("REPLACE_")) return undefined;
  const tags = raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  return tags.length ? tags : undefined;
}

const workflow = defineDurable(
  "add-facebook-leads-to-hubspot-and-mailchimp",
  async (ctx, rawInput) => {
    const parsed =
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput;
    const input = InputSchema.parse(parsed) as z.infer<typeof InputSchema> &
      Record<string, unknown>;

    const email = leadEmail(input);
    if (!email) {
      return { skipped: true, reason: "no-email", leadId: input.id };
    }

    const { firstName, lastName } = leadNames(input);
    const phone = leadPhone(input);

    const hubspotInputs: Record<string, string> = {
      email,
      firstname: firstName,
      lastname: lastName,
      lifecyclestage: HUBSPOT_LIFECYCLE_STAGE,
    };
    if (phone) {
      hubspotInputs.phone = phone;
      hubspotInputs.mobilephone = phone;
    }
    if (!HUBSPOT_LEAD_STATUS.startsWith("REPLACE_")) {
      hubspotInputs.hs_lead_status = HUBSPOT_LEAD_STATUS;
    }

    const contact = await ctx.step(
      `upsert-hubspot-contact-${input.id}`,
      async () =>
        sdk.runAction({
          appKey: "hubspot",
          actionType: "write",
          actionKey: "upsert_contact",
          connection: "hubspot",
          inputs: hubspotInputs,
        }),
    );

    const tags = mailchimpTags(MAILCHIMP_TAGS);
    const subscriber = await ctx.step(
      `add-mailchimp-subscriber-${input.id}`,
      async () =>
        sdk.runAction({
          appKey: "mailchimp",
          actionType: "write",
          actionKey: "memberCreate",
          connection: "mailchimp",
          inputs: {
            list_id: MAILCHIMP_LIST_ID,
            email,
            member_status: MAILCHIMP_MEMBER_STATUS,
            update_existing: MAILCHIMP_UPDATE_EXISTING,
            ...(tags ? { tags } : {}),
          },
        }),
    );

    return {
      leadId: input.id,
      email,
      hubspotContact: contact.data[0] ?? null,
      mailchimpMember: subscriber.data[0] ?? null,
    };
  },
);

export default workflow;
