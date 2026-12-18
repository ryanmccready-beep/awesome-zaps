import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import { BOT_NAME, FORM_ID } from "./config.ts";

const sdk = createZapierSdk();

// The trigger delivers each answer under its question ID, next to response details like responseId and createTime.
const InputSchema = z.record(z.string(), z.unknown());

const FormSchema = z
  .object({
    info: z.object({ title: z.string().default("") }).loose(),
    items: z
      .array(
        z
          .object({
            title: z.string().default(""),
            questionItem: z
              .object({
                question: z.object({ questionId: z.string() }).loose(),
              })
              .loose()
              .optional(),
            questionGroupItem: z
              .object({
                questions: z
                  .array(
                    z
                      .object({
                        questionId: z.string(),
                        rowQuestion: z
                          .object({ title: z.string().default("") })
                          .loose()
                          .optional(),
                      })
                      .loose(),
                  )
                  .default([]),
              })
              .loose()
              .optional(),
          })
          .loose(),
      )
      .default([]),
  })
  .loose();

const AuthSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    user_id: z.string().optional(),
  })
  .loose();

type Question = { id: string; title: string };

async function getJson(url: string, connection: string): Promise<unknown> {
  const response = await sdk.fetch(url, { connection });
  if (!response.ok) {
    throw new Error(`${connection} returned ${response.status} for ${url}`);
  }
  return response.json();
}

// Answers are the respondent's own text, so Slack's control characters are escaped to keep them from becoming links
// or mentions.
function escapeSlack(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function answerText(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(", ");
  }
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).trim();
}

// Grid questions hold one question per row, titled "Question (Row)".
function listQuestions(form: z.infer<typeof FormSchema>): Question[] {
  return form.items.flatMap((item) => {
    if (item.questionItem) {
      return [{ id: item.questionItem.question.questionId, title: item.title }];
    }
    return (item.questionGroupItem?.questions ?? []).map((row) => ({
      id: row.questionId,
      title: `${item.title} (${row.rowQuestion?.title ?? ""})`,
    }));
  });
}

function buildMessage(
  formTitle: string,
  questions: Question[],
  input: Record<string, unknown>,
): { text: string; answered: number } {
  const answers = questions
    .map((q) => [q.title, answerText(input[q.id])] as const)
    .filter(([, answer]) => answer !== "")
    .map(([title, answer]) => {
      const label = /[?:]$/.test(title.trim()) ? title.trim() : `${title}:`;
      return `*${escapeSlack(label)}* ${escapeSlack(answer)}`;
    });
  const from = answerText(input.respondentEmail);
  const lines = [
    `*New response to ${escapeSlack(formTitle || "your form")}*`,
    ...(from ? [`From ${escapeSlack(from)}`] : []),
    ...answers,
    `<https://docs.google.com/forms/d/${FORM_ID}/edit#responses|See all responses>`,
  ];
  return { text: lines.join("\n"), answered: answers.length };
}

const workflow = defineDurable(
  "dm-yourself-new-google-forms-responses-in-slack",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const form = await ctx.step("get-form-questions", async () => {
      const body = FormSchema.parse(
        await getJson(
          `https://forms.googleapis.com/v1/forms/${FORM_ID}`,
          "google-forms",
        ),
      );
      return { title: body.info.title, questions: listQuestions(body) };
    });

    const { text, answered } = buildMessage(form.title, form.questions, input);
    if (answered === 0) {
      return { skipped: true, reason: "no-answers" };
    }

    const me = await ctx.step("find-me", async () => {
      const body = AuthSchema.parse(
        await getJson("https://slack.com/api/auth.test", "slack"),
      );
      if (!body.ok || !body.user_id) {
        throw new Error(`Slack couldn't identify the user: ${body.error}`);
      }
      return body.user_id;
    });

    const sent = await ctx.step("send-response-dm", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "direct_message",
        connection: "slack",
        inputs: {
          channel: me,
          text,
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return { answered, sent: sent.data[0] ?? null };
  },
);

export default workflow;
