import { moreQuestions } from "@/app/[lang]/practice/actions";
import { api } from "@/lib/api";

// More questions for a session whose step isn't finished yet; none once it is.
export const POST = api<{ id: string }>(async ({ params: { id } }) => ({ items: await moreQuestions(id) }));
