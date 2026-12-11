import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropicClient, type LLMMessage } from "@/lib/llm";
import { buildShopifyAnthropicTools } from "@/lib/shopify/tool-definitions";
import { executeShopifyTool, isShopifyToolName, type ShopifyCapabilities } from "@/lib/shopify/agent-tools";
import { CALENDAR_TOOLS, executeCalendarTool, type CalendarToolContext } from "./calendar-tools";
import {
  buildUberAnthropicTools,
  executeUberDirectTool,
  isUberToolName,
  UBER_TOOL_GUIDANCE,
} from "@/lib/uber-direct/agent-tools";
import {
  BOTH_DELIVERY_GUIDANCE,
  buildJustEatAnthropicTools,
  executeJustEatTool,
  isJustEatToolName,
  JUST_EAT_TOOL_GUIDANCE,
} from "@/lib/just-eat/agent-tools";
import { dateAndLanguageLine, DEFAULT_CALL_TIME_ZONE } from "@/lib/widgets/call-context";

// The tool-use loop for the chat/relay pipeline. Runs the same single-turn
// shape as AnthropicProvider.generateReply, but with tools enabled and a loop
// that executes them — the caller (lib/conversation/handle-turn.ts) only ever
// sees the final text reply and the total token usage across every call this
// made, so billing/usage recording there needs no changes.
//
// It was the calendar's loop first. It is shared now because an agent for a
// webshop that also takes bookings has to do both in one conversation, and
// because the voice pipeline (Vapi) already dispatches both kinds of tool from
// a single place — chat drifting from that would mean a customer's agent
// behaving differently depending on whether they typed or called.

export interface ShopifyToolLoopContext {
  widgetId: string;
  capabilities: ShopifyCapabilities;
}

// Delivery tools — Uber Direct and/or Just Eat (JET Go) — for an agent with a
// complete, enabled setup of each.
export interface DeliveryToolLoopContext {
  widgetId: string;
  customerId: string;
  uber: boolean;
  justEat: boolean;
}

export interface ToolLoopResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
}

const MAX_TOOL_ITERATIONS = 4;
const FALLBACK_REPLY =
  "Beklager, jeg kunne ikke afslutte det lige nu. Prøv igen om lidt, eller kontakt os direkte for at booke.";

function buildTools(
  calendar: CalendarToolContext | null,
  shopify: ShopifyToolLoopContext | null,
  delivery: DeliveryToolLoopContext | null
): Anthropic.Tool[] {
  const tools: Anthropic.Tool[] = [];
  if (calendar) tools.push(...CALENDAR_TOOLS);
  if (shopify) tools.push(...(buildShopifyAnthropicTools(shopify.capabilities) as Anthropic.Tool[]));
  if (delivery?.uber) tools.push(...(buildUberAnthropicTools() as Anthropic.Tool[]));
  if (delivery?.justEat) tools.push(...(buildJustEatAnthropicTools() as Anthropic.Tool[]));
  return tools;
}

// Appended to the widget's own prompt so the model knows what it can do and
// what today's date is. Only the parts that apply are added: telling an agent
// about a calendar it hasn't got is how you get it offering to book.
function buildToolGuidance(
  calendar: CalendarToolContext | null,
  shopify: ShopifyToolLoopContext | null,
  delivery: DeliveryToolLoopContext | null
): string {
  // Copenhagen's date with weekday and the week ahead, not UTC's bare ISO
  // date: just after midnight UTC was still "yesterday", and without the
  // weekdays the model has to do the date arithmetic for "på mandag" itself.
  const parts: string[] = [dateAndLanguageLine("da", new Date(), calendar?.timezone ?? DEFAULT_CALL_TIME_ZONE)];

  if (calendar) {
    parts.push(
      `I kan tjekke ledige tider og booke møder direkte via de tilgængelige funktioner (check_availability, book_meeting). Kalenderens tidszone er ${calendar.timezone}. Book kun en tid kunden eksplicit har bekræftet, og tjek altid ledighed først.`
    );
  }

  if (shopify?.capabilities.products) {
    parts.push(
      "Virksomheden har en webshop. Brug search_shopify_products hver gang kunden spørger om et produkt, en pris, en størrelse, en farve, et varenummer eller lagerstatus — slå altid op, og svar aldrig ud fra hukommelsen. " +
        "Nævner du et produkt, så afslut med et klikbart link i formatet [Se produkt](url), hvor url er kopieret ordret fra tool-svarets 'url'-felt. Opfind aldrig et link."
    );
  }

  if (shopify?.capabilities.policies) {
    parts.push(
      "Spørgsmål om levering, leveringstid, fragtpris, retur eller betingelser besvarer du med get_shopify_shop_info — butikken redigerer selv teksterne, så gæt aldrig."
    );
  }

  if (shopify?.capabilities.orders) {
    parts.push(
      "Du kan slå ordrestatus og tracking op med get_shopify_order_status. Spørg altid kunden om deres ordrenummer først, og oplys kun om den ordre de selv har nævnt."
    );
  }

  if (delivery?.uber) parts.push(UBER_TOOL_GUIDANCE);
  if (delivery?.justEat) parts.push(JUST_EAT_TOOL_GUIDANCE);
  if (delivery?.uber && delivery.justEat) parts.push(BOTH_DELIVERY_GUIDANCE);

  return parts.join(" ");
}

async function executeTool(
  name: string,
  input: unknown,
  calendar: CalendarToolContext | null,
  shopify: ShopifyToolLoopContext | null,
  delivery: DeliveryToolLoopContext | null
): Promise<string> {
  if (isJustEatToolName(name)) {
    if (!delivery?.justEat) return "Levering med Just Eat er ikke sat op, så det kan du ikke gøre.";
    return executeJustEatTool(name, (input ?? {}) as Record<string, unknown>, delivery.widgetId, delivery.customerId);
  }
  if (isUberToolName(name)) {
    if (!delivery?.uber) return "Levering med Uber er ikke sat op, så det kan du ikke gøre.";
    return executeUberDirectTool(name, (input ?? {}) as Record<string, unknown>, delivery.widgetId, delivery.customerId);
  }
  if (isShopifyToolName(name)) {
    if (!shopify) return "Webshoppen er ikke forbundet, så det kan du ikke slå op.";
    return executeShopifyTool(name, (input ?? {}) as Record<string, unknown>, shopify.widgetId);
  }
  if (!calendar) return "Kalenderen er ikke forbundet, så det kan du ikke slå op.";
  return executeCalendarTool(name, input, calendar);
}

export async function generateReplyWithTools(params: {
  model: string;
  systemPrompt: string;
  messages: LLMMessage[];
  maxTokens: number;
  calendar: CalendarToolContext | null;
  shopify: ShopifyToolLoopContext | null;
  delivery?: DeliveryToolLoopContext | null;
}): Promise<ToolLoopResult> {
  const delivery = params.delivery ?? null;
  const client = getAnthropicClient();
  const tools = buildTools(params.calendar, params.shopify, delivery);
  const systemPrompt = `${params.systemPrompt}\n\n${buildToolGuidance(params.calendar, params.shopify, delivery)}`;

  const conversationMessages: Anthropic.MessageParam[] = params.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
    const response = await client.messages.create({
      model: params.model,
      system: systemPrompt,
      max_tokens: params.maxTokens,
      tools,
      messages: conversationMessages,
    });

    totalInputTokens += response.usage.input_tokens;
    totalOutputTokens += response.usage.output_tokens;

    if (response.stop_reason !== "tool_use") {
      const content = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === "text")
        .map((block) => block.text)
        .join("\n")
        .trim();
      return { content, inputTokens: totalInputTokens, outputTokens: totalOutputTokens };
    }

    conversationMessages.push({ role: "assistant", content: response.content });

    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      const resultText = await executeTool(block.name, block.input, params.calendar, params.shopify, delivery);
      toolResults.push({ type: "tool_result", tool_use_id: block.id, content: resultText });
    }
    conversationMessages.push({ role: "user", content: toolResults });
  }

  // Exhausted the loop without a final text turn (e.g. the model kept
  // calling tools) — fail safe with a message the caller can speak/display,
  // rather than throwing and losing the turn's usage accounting.
  return { content: FALLBACK_REPLY, inputTokens: totalInputTokens, outputTokens: totalOutputTokens };
}
