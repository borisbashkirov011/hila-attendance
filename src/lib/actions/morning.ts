"use server";

import { updateTag } from "next/cache";
import { MORNING_CACHE_TAG } from "@/lib/data/morning";

export async function refreshMorningAction() {
  updateTag(MORNING_CACHE_TAG);
}
