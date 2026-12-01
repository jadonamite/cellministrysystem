import type { ContactOutcome } from "@/lib/types";

export const STATUS_LABEL: Record<ContactOutcome, string> = {
  answered: "Answered",
  no_answer: "No answer",
  messaged_only: "Messaged",
  not_contacted: "Not called yet",
};
